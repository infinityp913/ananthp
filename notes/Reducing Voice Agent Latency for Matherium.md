---
title: Reducing Voice Agent Latency for Matherium (Voice Agents for Customer Service/Visa Interviewer)
date: 2023-07-12
tags: []
draft: false
aliases:
---

### Solving latency issues

Timestamps for intro

```
0s 0ms [14:40:06.708]: Sent POST req to run Go client

0s 93ms [14:40:06.801] Initialized whisper model

0s 94ms [14:40:06.802] Sent POST req to Flask server for Intro’s pcm data {took 1ms}

0s 830ms [14:40:07.538] Received pcm data from Flask server and started streaming process {took 736ms from last step}

2s 285ms [14:40:8:993] Browser received the audio track and immediately started playing {this took 1s 455ms from last step}

Timestamps for “Unfortunately the plan doesnt cover dental” response

0s 0ms [14:40:18.196] Starting Whisper STT inference

0s 896ms [14:40:19.092] Finished Whisper STT inference {took 896ms from last step}

0s 897ms [14:40:21.093] Sending user speech to Flask via POST req {took 2ms form last step}

1s 519ms [14:40:21.715] Received pcm array response from Flask and started streaming{took 622ms from last step}

4s 015ms [14:40:24:211] Started playing track on browser {took 2s 496ms from last step}

Timestamps for “I don’t know about that…” response

0s 0ms [15:19:13.575] Starting Whisper inference

1s 029ms [15:19:14.604] Finished Whisper STT inference {took 1s 012ms form last step}

3s 029ms [15:19:16.604] Sending user speech to Flask via POST req {took 2s from last step} — WHY 2s??

5s 493ms [15:19:19.068] Received pcm array response from Flask and started streaming {took 2s 464ms from the last step}

7s 729ms [15:19:21.304] Started playing track on browser {took 2s 236ms}
```

places we can reduce latency

- Finished whisper STT inference → sending user speech to Flask. IT’S 2S BECAUSE OF *llmtime* in the PromptBuilder.
    - *llmtime* in PromptBuilder defines how much time Ria should wait when a gap in speech is detected before it can send the transcribed end-user speech to the Flask server for response generation.
    - More precisely, it is the duration of a timer which is reset when end user speech transcriptions stop coming in to the Go client. If another transcription comes in before timer goes off, the timer is reset. If the timer goes off, the collected transcriptions are sent off to the Flask server.
    - Even if there’s no speech the timer goes off but tryCallEngine doesn’t send anything to Flask if the prompt is empty.
    - The way the code is designed, Ria waits for *llmTime* after the end user’s speech, so this adds to the entire latency of Ria’s response. I reduced it frorm 2s to 1.5s but this period is important and shouldn’t be reduced further since if it’s too low Ria will start chunking user speech into tiny bits and responding to each separately. Experimentally 1.5-2s is ideal.
    - Actually, with 1.5s it seems to chunk more, with seemingly small rbeaks in speech. reverting to 2s.
    - This above problem seems to have happened due to low VAD threshold. On doubling the VAD threshold, the splitting up of end user sentences seems to have been solved. Trying 1.5s again now — didn’t work. Back to 2s
- ~~Removing logs? — could affect the binary?~~
    - how long it takes for intro: 3s 31ms, how long it takes for dental response 6s 40ms, how long it takes for idk response:
    - how long it takes for intro: 3s 40ms, how long it takes for dental response 5s 77ms, how long it takes for idk response: 7s 81ms
    - didn’t reduce latency
- ~~We were locking grotuine execution during the Flask POST req because of the lock for p.currentstate. We can avoid that by lockign and unlocking around the getJson() call — seeing if that reduces latency~~
    - how long it takes for intro: 3s 34ms, how long it takes for dental response 7s 77ms, how long it takes for idk response: 6s 13ms
    - getJson from Flask — dental response: 595ms, 616ms, 608ms, idk: 2s 549ms
- Check stt pipeline like filterSegment, see if there are any expensive operations of little value
    - removing filtersegment didnt change latency
- ~~Confirm that locking strategy is appropriate and is for minimum duration necessary~~ — seems liek it’s optima
- Replace TTS with C++ based one and chunk the PCM and encode it in goroutines

- **<u>Priority #2</u>** [PAUSED — last was that we got the go func to be fast again. we need to handle resources, etc properly for the goroutines. this must be what’s leading to unexpected behaviors. did waitgroup and mutex (latter made it slow). see what else to do? revisit chatgpt’s answer about ranodm interleaving when not using mutex. Latency Fix - Parallelize encoding of the PCM array received from the flask server
    1. OK so Encode() actually does do chunkPCM, returning a frames[] array
    2. chunkPcm uses a for loop to go through all the frames. However, since it’s appending to the frames[] array and sequentially slicing the pcm[] array, it seems like we can’t parallelize it easily
    3. it MIGHT be difficult to parallelize Encode() too with a goroutine since we append the frames into opusFrames in each iteration. not sure if a goroutine would mess up the order
    4. OK WE SUCCESSFULLY PARALLELIZED the for loop inside Encode(). GOROUTINES WORK DIFFERENTLY than we thought
    5. BUT, the resulting Ria voice is noisy — what did we change from the og for loop code
        1. opusFrames have cap=len instead of 0 len and cap=len(frames)
    6. try removing go and see if the func call causes noise or not
    7. damn ok so it’s the go that’s causing the problem
    8. maybe…the nois ehappens because the ProcessOutgoingMedia() is run in a goroutine too. So, it could be trying to stream out unfinished data? what if I remove the go from POM? Will try it on the riasayshello — the intro didn’t even play and it wouldn’t listen to end user audio
    9. tryign to put both ae.encode and Pom inside a func and make it a goroutine — to make POM run sequentially after encode, while also being in a goroutine — this time the audio played, but it’s still noisy. so POM NEEDS TO BE IN A GOROUTINE but POM executing sequentially after encode doesn’t help the noise — see what happens if you remove the go from the encode code and add the combined goroutine of ae.Encode and POm to tryCallEngine, does the go over ae.Encode() make anythign faster? — wait maybe it’s faster?? the idk response seems faster, right? — maybe we can do this in tandem with the encoding parallelization??? WE NEED TO DO THIS FOR THE STALLMSGS() call too — ok that might have been coz of the noisy input audio that it seemded faster, it captured an input before i was done speaking?
    10. IS IT BECAUSE go a.sendMedia()???!!! do we make it non-goroutine? — ok wait doing that makes it stream nothing. — wait what if i do a.enc.Encode() and SendMedia in the same goroutine. becuase i basically want sendMedia to happen after aenc.Encode() and still have sendMedia run in a goroutine, first testing if the audio gets streamed or not now — it streams!! now testing with go on the encoder.encode()  —  still noisy T_T. so seems like the sendMedia running in a separate goroutine was not the issue — wait just gonna try adding the waitgroup code and see if that somehow fixes the noise
    11. it seems to have gotten slow, removing the combined goroutine of a.enc.Encode and a.sendMedia. — still slow, ok i think it’s the waitgroup thing that’s making it slow, removing it
    12. it’s still slow, it seems like the timings have gone back to og and this is WITH the encoding in a goroutine. idk response is around 7-8s. i dont understand what changed — remoe the go from encoder.encode() and then see if it’s the same time or not
    13. TODO: also try making for iterations inside sendMedia into goroutine
    14. CHECK IF GOROUTINE ARE USING ANY SHARED RESOURCES 
    15. OK WE GOT BAKV THE FATS RESPONSES WITH THE NOISE. SO, 1) I ADDED THE WAITGROUP CODE BECAUSE apparently thatr’s imp coz it make sthe main goroutine wait for all the goroutines to finish before proceeding with execution. this avoids premature exits 2) HAD FORGOTTEN TO ADD Wg.Wait() after the loop — that didn’t fix the noise thing 😕
    16. Also, we got a Segmentation violation on running once, so there’s something going on with the goroutines that could cause this to happen randomly need to figure out why that happened — TODO: need to handle errors from encodeToOpus()
    17. ok, so the issue is that opusFrames could be read by sendMedia goroutine and this could cause race conditions. HOWEVER, we are using a wait group so it should wait for all the iterations before going to sendMedia goroutines
    18. added a mutex to sync access to opusFrames but that didn’t fix the noise and it made it a bit slower, close to og but faster. — the mutex, acc to chatgpt, will help make sure the frames are written correctly if there is any interleaving but the input frames are discrete elements in an array and they’re being written to discrete indices. so it’s actually fine
    19. are we not handling memory resources properly with the goroutine? —- wait this happens to the blank audio prepended too. ok that’s normal, coz we’re directly prepending to the pcm array
    20. any experiments to test what’s going on? — removed just the waitGRoup and left the mutex in — still noisy
    21. could the opus library be incompatible fro concurrency? — can’t really find anything online confirming this. maybe it’s just a chatgpt hallucination
    22. it also seems like encodeToOpus isn’t accessing any resource that can be simultaneouslt accessed by other goroutiens — waittt, unless the the var frame is a shared resource. but if i remember correctly, it’s not and the way we used it is the recommended way
    23. trying to use a diff var inside the function. ie using a diff var name — didn’t work. Redeclaring the frame and idx vars didn’t fix it either
    24. tried passing pointer to frame (frame_ *PcmFrame) — didn’t work
    25. tried go vet cmd/rtc-whisper-client.go — no output
    26. removing the mutex didn’t work
    27. adding a mutex to encodeToOpus — didn’t work
    28. locking and unlocking the entire func body — if this doesn’t fix it then it must not be a race condition. it must be something else — it didn’t fix it. it’s something else 
    29. removing the two steps from the goroutine one at a time to check where the problem is — first put encodeToOpus out — ok that fixed it. the encodeToOpus doesn;t work inside goroutine. Trying encodeToOpus inside goroutine and assigning to thre array outside — that didn;t work at all, no audio
    30. Create new deep copied o Objects for every iteration. This is to see if there’s any shared info that the o object is passing on to the next iteration which causes serial to work but overlapping to not work. If there’s noise after this then there is some info being passed on from each iteration to the next — ~~there’s no noise on doing this~~ — we accidentally did a shallow copy, because the struct has a non-primitive type https://medium.com/@aryehlevklein/deep-copy-in-go-golang-using-generics-and-goland-intellij-329ae1d2750b  — to make a deep copy we’ll have to manually make copies of the 
    31. i created new opusEncoders in each iteration using the NewOpusEncoder() func. This led to noise — although the noise is a bit diff intersetingly. like, you csan’t hear noise in the leading blank audio, and even in the actual audio the noise seems different
    32. printed the contents of o when there’s no noise (ie when it executed serially), o.channels, o.frameSizeMs, o.sampleRate stay constant
    33. ok we thought of keeping the closure func in Encode() serial and instead, calling the sendMedia’s for loop contents inside the Encode() for loop (had to shift the whole function to audio-engine and export some fileds in structs in encoder.go because of import cycles).  But now we realized that send data to mediaOut is blocking until it’s received at mediaIn, which is why sendMedia was run as a goroutine after Encode().  — i could put the sendMedia logic inside a closure goroutine and see — doing that seemed to work coz all the logs came in, 262 encoded opus frames as well as 262 samples written to rtc.audioTrack, BUT there’s no audio… ok it’s inside Start()’s infinite loop. Ok maybe the encoding and sending media samples is happening too fast, like the webrtc connection hasn’t been established yet? is that why saturday put a 20ms sleep in sendMedia? Now, that we’re skipping the “collect in opusFrames array” step do we have to increase the sleep? doubled it to 40ms, changed to 100ms — no change. seems like thats not the issue.it’s stopping at Start(), the timer’s not going off. So, for some reason, sendMedia running as a goroutine inside ae.Encode() is imp, that enables stuff after ae.Encode() to run while mediaSamples are being created. 1 way is to put Encode() in a go closure and run it — didn’t fix it, but now the Encode() and processOutgoingMedia side mediaIn receiving code seem to be working togetehr like before. Maybe it’s because the 40ms sleep is inside a go closure which lets the outer Encodign loop to keep working. Putting the 40ms sleep outside the sendMedia go closure — WAIT THAT SEEMED TO HAVE WORKED, but there’s gaps in the speech, changing to 20ms sleep — ok that fixed it BUT it’s not fast, still 8s for idk resp
    34. putting go befor ehte closure inside Encode() makes the fcontrol stop at Start()’s infinite loop again — is it because it’s too fast?, maybe it’s because the 20ms delay doesn’t work now. Either way, we don’t want to put go at closure func with sendMedia logic inside it, this would jumble the media samples’ order on the channel.
    35. 1) We tried parallelizing encoding, that didn’t work because of some info being passed between iterations. (the mem array used to manage the Encoder struct: `Memory for the encoder struct allocated on the Go heap to allow Go GC to manage it (and obviate need to free())`. 2) We tried putting sendMEdia’s logic inside Encode to avoid collecting in an array to send on the channel, this didn’t give us any noticeable time reduction.
    36. for 2) above, check how much time does normal serial Encoding taking with collecting an opusFrames array. This is to see how much time we were looking to save with 2). For ria intro it took just 42ms (between “before encode” and “encoded 266 opus frames”) and for idkr esponse it took 70ms (between “before encode” and “encoded 460 opus frames”).
    37. ~~processOutgoingMedia takes a long time~~ — but that’s for when streaming has already started
    38. Do multiple trials and measure time for 1) (pcm array reception → audio played at browser) and for 2) encoding, 3) any subsequent steps until audio is heard at browser
    39. Trials
        1. seems like the 2s 100ms involves writing samples to rtc.audioTrack
        2. most of the time is used in converting opus to sample and then writing sample to the audioTrack. It takes ~2s 100ms for the first sample to reach the browser? — i was right. it’s the step after encoding, converting to sample and writing to audioTrack that takes 
            
            
            | pcm reception → audio playing | encoding | subsequent steps |
            | --- | --- | --- |
            | 2s 200ms | 69ms | missing - 2s 100ms |
            | 2s 265 | 71ms | 2s 193ms |
            | 2s 321ms | 71ms | 2s 250ms |
    40. Is there some buffer in the rtc.audioTrack object that waits to be filled before sending to the browser. Is audioTrack (thebobject) the right tool to be used for sending media samples? can we use a diff one with a diff buffer size — doesn’t seem like trackLocalStaticSample uses a buffer…It’s the AddTracnseiver function that creates a transceiver with properties — however even that doesn’t have buffering
    41. putting goroutines on POM and sendMedia both causes it to hang at Start()’s infinite loop. putting a goroutine only on POM, does work but no reduction in latency. putting a goroutine only on sendMedia
    42. can we reduce packet size to reduce streaming? header size may not be reduced much. but maybe we could reduce the actual emdia size? reduce th data precision?
    43. ~~Changing float32 instances to float16 to accept float16 pcm array, everywhere EXCEPT: decodepacket(0, convertToBytes(), Decode(), the lin `buf := make([]float32, frameSize)` in encoder_test.go~~ — CAN’T accept float16, the encoding libray we used https://github.com/hraban/opus/tree/v2 only has an EncodeFloat32() function and not one for float16 - so we can’t use any other data type besides float32
    44. it shouldn’t take 2.1s. why is it taking so long? check the pion webrtc repo for clues
    45. is converting to media.Sample and writing to a TrackLocalSampleStatic the best way to do it? seems like there could be a better way since it’s taking 2.1s. wav from mycroft ai can eb directly attached to an audio element. but maybe webrtc does need to convert to media samples? or is it the writing to audiotrack and then its (automatic?) passing on to the transceiver that makes it slow?
    46. trying out mycrost tts, faster. it sends back wav encoded byte arrays. it’s a single idmensional array as opposed to 2d array with the opus frame array. this happens because of chunkPcm. which chunks the pcm array into 20ms frames. 
    47. just realized that increasing the frame size could make encoding slower but streaming faster. doublign frame size from 20ms to 40ms — wait maybe that worked??
    48. TRY HOW TO STREAM WAV ENCODED BYTES WITH WEBRTc - AUDIO/WAV
        1. the ffmpeg  command from the uberduck article outputs to an ogg file. how to output to a byte array? — doesn’t seem like it’s possible to get a byte array out of ffmpeg
        2. option 1 — convert wav bytes to opus bytes and then media samples and stream as usual — two way: 1) ffmpeg with libav (~~found one go lib but it’s 5 years old not maintained~~ — this one doesn’t really do anythign with ffmpeg. The ffmpeg-go lib SEEMS LIKE IT might support outputing to a buffer — have to write wav_arr to stdin and read the opus output from stdout — did this but get an error exit status 127, becuase ffmpeg or libopus is not installed??), 2) gstreamer: couldn’t find a good go lib, there’s one but they say not to use it for prod, not tested — that’s ok we should just try it out
        3. ~~option 2 — convert wav bytes (after chunking) to media samples and stream as usual~~ — this led to some weird noisy audio
    49. how to make the longer frame size work
    50. things to try for latency reduction
        1. gst go lib — figure out how to use gst to convert wav to opus TO/FROM BYTE ARR — `gst-launch-1.0 filesrc location=filename.wav ! wavparse ! audioconvert ! opusenc ! oggmux ! filesink location=sine.ogg` — this writes to a file though, tried to see if it'll work, ended up with some error, check it out— unclear to me how to write to a byte array instead of a file, pausing for now!, see if that can be done with gst go lib, implement it — go-gst doc is hard to understand — 1.5 hour
        2. ffmpeg go lib — ~~see how to do system upgrade, fix the pacman cache files being corrupted error~~ — successfully upgraded but the error `ffmpeg: symbol lookup error: /usr/lib/libavcodec.so.60: undefined symbol: JxlDecoderSetImageOutBitDepth, version JXL_0` remains… — fixed this by compileing ffmpeg-full, went to p24n’s ~/builds//ffmpeg-full dir, did a git pull and then did yay -S ffmpeg-full, this recursively installs all dependencies. ffmpeg command on the terminal worked after this, however, node broke. it was missing some lib .so file. Fixed it by doing sudo pacman -S node. ffmpeg continued to work. However, found out that the command used in ffmpeg-go ie `ffmpeg -i pipe:0 -ac 2 -c:a libopus -page_duration 2000 pipe:1` doesn’t work. As described in this forum post we have to define the format for the output for example, if using signed 16-bit little-endian format then command would be `ffmpeg -i pipe:0 -ac 2 -c:a libopus -page_duration 2000 -f <u>**s16le**</u> pipe:1`. Need to figure out what format to use. — ok went ahead with s16le to test the go code, and even thought it works for the command line, it exits with status 183 in the ffmpeg-go code
        3. FOR EACH of the above options, we need to test for two suboptions: 1) the current way of receivign audio as a string embedded in a json, which is then converted to a byte array 2) receiving audio as a standalone byte array, this is enabled by the fact that flaks sends audio as binary data in the post as a audio/wav mime type.
        4. 
            1. 1) when doing pipe in testing/coding test the whole thing with get_response_audio, and write code to directly get audio/wav data and pass it to ffmpeg.Input ie os.stdin.write
            2. 2) FIRST TEST with a wav file, piping it to the ffmpeg-go code to test that piping mechanism (os.stdin read/write and the pipe:0,1 things). 
                1. got the 183 exit status again 
                2. on doing writing to stdin before ffmpeg, the control for some reasons tops at `_, err = os.Stdin.Write(dat)`. 
                3. ok, based on this issue https://github.com/u2takey/ffmpeg-go/issues/54 I added a WithInput() call rigth after Input() and passed os.Stdin to it. the status 183 error went away. But, it seemed to have stalled there — ok wait seems like it printed `compiled command: ffmpeg -i pipe:0 -ac 2 -c:a libopus -f s16le -page_duration 2000 pipe:1` to the stderr
                4. ok lets test with the way they;ve done it in that github issue. Pass the fd of the wav fle directly to WithInput — see if that works. ok it dind;t play the audio but it went to reading from stdout code — ok it seems like the reading from stdout code is blocking.
                5. With the WithOutput(buf, os.Stdout) option after Output and using a buffer, audio finally streamed to the browser. however, the audio is just noise.
                6. OKAY — WE WERE USING THE WRONG AUDIO FORMAT IN `-f`. Instead of `s16le` we must use `ogg` — this didn’t fix it
                7. ok, testing if it’s the piping to stdout that’s causing issue by writing directly to a file and playign that. — ok this works flawlessly. so it’s the piping to stdout that;s the problem
                8. In the ffmpeg-python doc they talk about run() where you can mention capture_stdout as an arg and set it to true. also try run_async() with pipe_stdin and pipe_stdout — Run() doesn’t seem to have capture_stdout in run() or have run_async() in ffmpeg-go. ALSO they use pipe: instead of pipe0/pipe1 — based on http://underpop.online.fr/f/ffmpeg/help/pipe.htm.gz both are correct. 0,1 are for stdin and stdout. if numbers aaren’t mentioned, reading is from stdin and writign to stdout.
                9. interestingly, ffmpeg-python doesn’t have WithOutput but ffmpeg-go does
                10. also, interestingly, in ffmpeg-go there is a TestPipe() function that seems to pipe from stdin and pipe out to stdout. HERE, they use WithOutput with just a buffer passed in to capture the data — used withoutput with only buf (no os.stdout) passed in, got noise. IT MIGHT BE the Bytes() func that’s not returning data properly — seems like Bytes() should be fine. it’s the only function used for getting data from a Buffer. — It COULD be ChunkOpus(). It seems to be fine tho — also, the noise being streamed is shorter than the actual file time length, increasing the sample rate would give us a shorter audio, — WE DONT RESAMPLE!!! resampled to 48000 Hz, it’s still just noise —  we can also resample with ffmpeg, try that — noise again and this time it was even shorter.
                11. trying removing page_duration — dind;t fix it. Interestingly, the TestPipe() passed the ffmpeg options to Input() not Output(). Trying that — this led to status 183 error, reverted.
                12. why are the contents of the opus_byte_arr still in binary and not numbers. it has chars like \x1a etc
                13. trying removign the resample option ar:16000 and just chunking it at 16KHz — didn;t work
                14. try writing to file with resampling to 16KHz — it worked flawlessly
                15. tried mimic’s example file with 22050 Hz chunking — nothing changed
                16. saved the output opus arr as an ogg file and see if it plays — IT PLAYED FLAWLESSLY — the issue must be with the chunking, probably the sample rate used?
                17. try resampling and chunking at 16KHz on latency-debug branch — ok nothing streamed, blank audio with 16KHz but not with 48KHz
                18. retry 48KHz on fasttts-file branch — noise and short
                19. trying converting opus_byte_arr into a single frame and sending, created new funcs sendMediaOpusByte and ConvertOpusBytesToSample — NO AUDIO
                20. tried creating a sample for each element in opus_byte_arr — NO AUDIO
                21. we know that chunking is the problem. up until that it’s fine. well it;s fine when we write to a file. is there a diff between writing to a file and streaming?
                22. Webrtc requires data be sent in "Samples”. And, these samples need a duration field which was set to 20ms. That’s why a single chunk or 1 chunk for each element didn’t work. 
                23. saving 48KHz (resampled with func) to a fil;e was not playable!!!
                24. ssaving 48KHz, resampleing WITH FFMPEG was playable!!!
                25. convert wav bytes to pcm and then to opus, right in ffmpeg — thiss could solve the bytes being in \xc0.. format instead of numbers — it’s still \xc0..etc and the saved file played normally but the stream was just noise — even pcm is \xc0.., etc
                26. maybe change the format of the pcm ffmpeg cmd from s16le to float32 or something similar? check audio formats here: http://trac.ffmpeg.org/wiki/audio types — trying f32le, f32be — no diff, link explainign diff between all these formats: https://www.reddit.com/r/ffmpeg/comments/ijsv4c/what_is_exactly_the_difference_between_all_these/ — btw they’re still binary digits and not numerals
                27. Assumption — on streaming from the wav file we hear noise but on playing it as a file we hear the audio normally, maybe that’s because of a diff format between file and streaming. try receiving the audio from get_response_audio and piping it throuhg ffmpeg and then <u>saving</u> and then <u>streaming</u> it. — tried this on latency-debug-fasttts branch. accepted audio/wav by using ioutil.readAll(response.Body). Got noise playing at the browser, data printed to console is hexadecimal and THE SAVED FILE CORRECTLY PLAYED “Hi this is Orca health insurance…” — so it’s not any fundamental diff between file and streaming audio data. IT MUST BE THE HEXADECIMAL THEN! ALSO, we successfully wrote code to pipe in data from the TTS along the way!!!
                28. ok interesting, on trying to convert the data form the TTS from hexadecimal to decimal I found that it had the RIFF$ prefix (indiciating RIFF formatted file) and then on slicing it out, found some illegal characters like u with an umlaut. so on copying and pasting the beginning of the data in chatgpt i found that it was the beginning of a wav header, indicating the RIFF format, file size, file type (WAVE), audio format (PCM), num of channels - 1, EVEN the sample rate - 22050
                29. as per psa’s suggestion, the wav-encoded array from the TTS (with the headers, etc) will probably play normally if it’s sent as a single chunk to the browser. now the question is — if there’s a long piece of audio, will it be faster to chunk it and send it or is the diff negligible? because, the chunking happensafter all encoding and processing, right before sending. SO, when <u>not chukning</u> we could save the time taken for chunkign but spend time in sending a large chunk in one go. BUT with chunking, we’ll spend extra time in chunking, but save time in the wait before audio play starts
                30. latency-debug-fasttts has get_response_audio while laency-debug-fasttts has get_response
                31. things to try out
                    1. ~~see if the get_response’s response has a wav header in its response — if it doesn’t then try use get_response’s json formatted audio data and pass it through the ffmpeg pipeline, we haven’t tried piping in (with the right code as we have now), chunking and streaming with get_response’s json audio~~ — it does have a header!!!
                    2. ~~send the whole data as a single sample, along with the header~~
                    3. is there a way to extract just the data and not the header from the wav data maybe using ffmpeg?
                32. ~~TRY sending the whole wav array as one chunk — modify framesize to be the duration of the whole audio, how do we do that?~~ —NO AUDIO, did we do the duration correctly? 
                33. did we need to pad
                34. ~~are we printing the audio, which is has headers, before or after ffmpeg. ie does the PCM/ogg audio have headers too?~~ — ~~we’re printing both, both have headers~~ — THE PCM DATA DOES NOT HAVE HEADERS!!! WE CAN CHUNK OVER THERE AND THEN ENCODE IT!!
                35. wrote chunkPcm func (that would take []byte and not []float32 as the one in audio-engine). ~~need to write  a new Encode() func that will operate on []PcmFrame and not []float32. we’re writing calling chunkPcm before Encode() and not inside the Encode() func for better readability.~~ — converted pcm data from byte to float and used old Encode() func for chunking and encoding. this produced noise. the pcm data is in numbers now because of conerting to float but they’re in 200s-300s and not 0.001, etc. i think the byte to float conversion is flawed, autocompleted by copilot. gonna simply cast each number to int and then float32 — ok i can kinda figure out the audio now, it’s still very noisy. trying direct to float32 instead of thru int16 — no diff. 
                36. tried doing 22050 sample rate in ffmpeg, no change — checking code throughout the pipeline
                37. trying to standardize the values in pcm_float_arr — THIS WORKEDA, WITH THE RIGHT MEAN ADN STD. we’re looking into standardizing it right at the TTS and then trying it out. concerned about time taken in converting the entire wav array to pcm and then the pcm array to float, sequentially. 
                38. three options
                    1. Sid is trying to create fastAPI server to call mimic’s internal functino to be abel to return a pcm — DONE
                        1. BRANCH EXPLANATIONS FOR latency-debug — Created a branch, latency-debug-fasttts-pcm, this will handle pcm data from get_response_audio_pcm. latency-debug-fasttts handles wav audio from TTS and latency-debug-fasttts-file handle json data from get_response
                        2. ok wrote code to accept standardized pcm data, accpeted it and converted to float32, assumed that it would be in bytes. This led to pure noise, couldn’t make out (almost like squealing). but TURNS OUT, the data we receive is already in numerals AND forgot that it’s not direct WAV or binary audio but its a JSON. so have to accept it like that AND can remove the conversion to float32
                        3. realized that the endpoint returns a string not a float32 arr so have to sequentially cast to float32
                        4. CHANGED RETURN FROM NEW_STATE TO 0, CHANGE IT BACK LATER
                        5. NOTHIGN PLAYED ON STREAMING, BUT THE FILE PLAYED NORMALLY!!! ok wait mimic3’s config file says that the channel count is 1 not 2!! THIS WORKED!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!! — but for some reason, the first part got chopped off. why??? could the input channel being 1 cause any issues? — ok when it’s input single channel and output dual channel, it  duplicates each value. how about i comment that if block? — nothing played when i did that. So we need dual channel and maybe the function doesn’t work properly causing it to chop off the top? doesn’t make sense tho since it simply duplicates the numbers
                        6. WAITTT is it getting cut off coz it’s too fast???? — try this out at trycallEngine!! — some issue on flaskk end, it always replies with this is orca …
                        7. try putting a sleep timer just for the intro to see if the whole thing will come now? — ok that worked, about 1200ms of sleep
                        8. ASK SID TO SEND PCM AS FLOAT32 ARRAY AND NOT STRING — did this!! didn’t reduce speed by much? maybe a few ms. removing flaks logs decrweased by 500ms!! 
                        9. LATENCY REDUCED BY 3ISH SECS. IDK RESPONSE TAKES 4.9 SECONDS!!! (prev was 8s)
                        10. gonna TRY REMOVING ALL LOGS IN another branch
                    2. ~~Last option is to try standardizing the pcm array within mimic so that the wav output is standrdized~~ DONE
                    3. ~~I will try the chatgpt answer about streaming wav packet.~~ 
        5. re-run the longer frame size code (checkout to latency debug and change the 3 places where framesize is set to 20, change to 40). see if you can test if the speed increase is because of the noise? log the end_user_pcm_log and confirm if there’s noise inthe end user audio. — 1 hour

### Latency timings now:

Total time for idk resp = 4.9s —> now 4.79 (after mimic standardized pcm output as float arrau,  GPU loading + removing logs on Flask and Go client)

1. sending req to TTs → getting pcm = 1.15s
2. encoding = 44ms
3. streaming = 565.774ms??

Status of branches

- latency-debug-fastts-pcm is the latest one with the standardized pcm fix that works and is faster than the old one (on main and also on latency-debug)
- can deltete latency-debug, latency-debug-fasttts, latency-debug-fasttts-file. BRANCH EXPLANATIONS FOR latency-debug — Created a branch, latency-debug-fasttts-pcm, this will handle pcm data from get_response_audio_pcm. latency-debug-fasttts handles wav audio from TTS and latency-debug-fasttts-file handle json data from get_response
- creating a new branch FROM latency-debug-fasttts CALLED tts-streaming — removed all unncessary commented code (kept the stallmsgs code). NOW, creating a new branch from THIS called latency-debug-fasttts-pcm-nolog to test with no debug logs
- 

Removed logs — not sure if it decreased latency by much but its 4.63-4.79s for idk resposne now!!

- Implementing streaming from TTS to Go client
    1. removed chunkOpus from rtc-whisper-client.go, make sure this didn’t break anything during testign — RMOEVE THIS LINE AFTER TESIGN
    2. curl command fro getting stream fro TTS: 
        
        ```bash
        curl -X 'POST'   'http://127.0.0.1:1800/smart_audio_stream'   -H 'accept: application/json'   -H 'Content-Type: application/json'   -d '{
        "request": {
        "client_id": "1",
        "prompt_repeated_response": "0",
        "curr_state": "2",
        "end_user_input": "Explain leg surgeries in 5 sentences"
        }
        }'
        ```
        
    3. using readBytes, the output recognized each character as a separate element. how do we go from this to a float array? how do we receive the float array as a float array? — FIXED IT WITH readString(”]”) and using a chatgpt created funciton called extractFloatArray to trim out square brackets and remove commas and just create a float array out of the numbers
    4. now the speeches are being streamed simultaneously so they’re getting overlapped. tried fixing with mutex on the entire body of POM but that didn’t work — tried mutex around encode and pom, added a goroutine around encode and pom with mutex around but outside goroutine, and then also tried putting mutex inside goroutine — nothing worked
    5. WAIT REMOVING go from pom WORKED!!! sendMedia still has go!!!
    6. ok now added code to have a conversation with Ria (copied the code from riasayshello to trycallengine and put the right prompt and state in the re) — the control gets blocked after the itnro is streamed because POM is not in a goroutine and reading from the channel blocks control
    7. using the GET endpoint get_audio to test if the streamed arrays are beign processed sequentially or not. Notes:
        1. for audio index 0, [252 124 171 216 227 6 109 234 147 182]
    8. realized that only the first sentence ie the first array gets streamed because without go, POM blocks at := range MediaIn when the values passed to the channel gets over — tried making it non blocking with select case default structure: https://stackoverflow.com/questions/3398490/checking-if-a-channel-has-a-ready-to-read-value-using-go — didn’t work. default case is called in between channel value reads too so it’s not that the default case is called after all the values form the channel is read. hence default case with a break won’t work
    9. wait saturday is doing the same thing, they have streaming from the llm and they use pom in a goroutine. how do they not having overlapping audio?? — they pad with silence, but that didn’t fix it. 
    10. they also call POM once, inside NewRTCConnection insetad of doing it every time we do encode. makes sense we don;t need multiple goroutines. maybe that’s the cause? we’re creating multiple goroutines that facilitate multiple streams going together? hmm - no change, it sitll overlaps. interestingly audio still streams as usual — IN TTS-STREAMING BRANCH, go processOutgoingMedia is called inside NewRTCConn
    11. the overlapping is happening because streaming code was written to handle one whole PCM array at a time. now we're streaming back to back PCM arrays so the browser receives the arrays faster than it takes for the whole array to play out. hence, for ex, the second array starts playing before the first array was done
    12. still not sure what makes saturday not overlap streams? do they actually not stream text from the LLM?
    13. Sid’s suggestion: put an additional field in OpusFrame (isLastFrame), in Encode(), make the last OpusFrame have this prop be true. In sendMedia, in the loop, check for this prop being true, and if true, send an additional media.Sample (which will be the last) with Data=null or something. On the POM side, keep checking for data=null and if null, break! — NEW BRANCH tts-streaming-marker — THIS WORKED, NO MORE BLOCKING AT THE POM LOOP. we were able to stream the entire speech, all the sentences!!! however, now it seems to transcribe random stuff and there was not ok status code form flask — looking into it — ITS BECAUSE WE HADN;T PUT request:{} in front of the json request!!! THAT FIXED IT !!
    14. now everything seems to work. there’s only a slight noise at the end of each Ria speech. it might be the nil sample we send at the end
    15. FIX THE NOISE AT THE END OF RIA SPEECH
    16. ~~MAP OUT TIMINGS FOR Ria speech~~
    17. make a new repo for index.js and webrtc-demo.js and .html and use that for updating


Latency timings after streaming implemented:

1. whisper transcription = 1.05s
2. req sent to flask → first resp received = 74ms!!!!!!! — HUGE REDUCTION
3. received resp → extracted float arrays → done encoding = 395ms { received resp → streaming start 639ms} → 1.763s so far
4. streaming start → first audio heard at browser = 

Latency timing (after streaming) for “I don’t know about that…” response. Total time= 5s

1. whisper transcription = 1.093s
2. transcribed → sending req to Flask = 1.501s
3. req sent to flask → first audio resp received = 69ms
4. received resp → extracted float arrays → done encoding → started streaming = 566ms 
5. streaming start → audio heard at browser = 682ms

Total = 3.911s

That is, updating whisper → audio heard at browser = X = 3.911s 

And X + network latency (1.089s) = 5.00s (this was recorded manually)

#2 is because of the buffer time for waiting for end user speech

— without logging = 4.91s

try:

1. ~~parallelizing float array extraction~~ — didn’t change much
2. ~~test with new chnages( extractfloatarrays in goroutine+tiny whisper) on nolog branch~~ — idk response is 4.26s now!! so, whisper tiny reduce 500ms and logging reduces around 100ms
3. ~~trying whisper tiny~~
    1. 4.62s for idk response. 592ms for whisper transcription
    2. test tiny for its transcriptions — whisper tiny transcriptions are not good. lots of wrong transcriptions.
4. t~~rying 8 threads for whisper on cpu instead of 4~~ — that didn’t change anything, even 16 threads didn’t change anything
5. putting whisper on GPU
    1. ~~need to find a way to create a WhisperModel with device set to GPU~~
    2. ~~params doesn’t have a function to set device~~ — ok the device option was for faster-whisper, a python lib
    3. try out this https://github.com/ggerganov/whisper.cpp#nvidia-gpu-support — tried compiling with `WHISPER_CUBLAS=1` — it compiled but doesn’t seem like the model is loaded onto the GPU
    4. https://github.com/ggerganov/whisper.cpp/tree/master?tab=readme-ov-file#nvidia-gpu-support - they use `WHISPER_CUDA=1` — trial 1 4.49s, trial2 4.60s,trial3 5.4s for idk response. — didn’t help much
    5. but whisper isn’t on the GPU when checking nvidia-smi
    6. WAIT, i’m putting this option while building rtc-go-client. i;m supposed to do it for WHISPER!!
    7. so the WHISPER_CUDA thing is to compile the whisper but the wayw e’re using whisper, it’s called within the go code. so i updated the whisper submodule and then reubilt everything but there wasn’t much change (trial 1 4.49s, trial2 4.60s,trial3 5.4s for idk response.) — propbably coz we didn’t ‘compile’ whisper to be using CUDA?
    8. we’re passing whisper’s location in the env vars. so how do we compile whisper with cuda. ok maybe the `make libwhisper.a` in whisper’s root dir is where we compile with cuda? Ran `WHISPER_CUDA=1 make libwhisper.a`. OK SEEMS LIKE IT’S WORKING, the compilation is returning a bunch of lines iwth cuda!! 
    9. then did `C_INCLUDE_PATH=/home/a13m/go/src/rtc-go-server/whisper.cpp LIBRARY_PATH=/home/a13m/go/src/rtc-go-server/whisper.cpp go build cmd/rtc-whisper-client.go`  — hmm it’s 4.49s still for idk resp
6. ~~try 1s for the buffer wait~~ — 1s buffer seems to be fine!!!
7. Done — the noise enduser speech was because the same framsSizeMs var was used for decodign incoming speech too. Fixed this, setting it to 20ms. However, latency remained the same ~~experiment with frame size for streaming~~ — or check for other ways for streaming, see if we can do something with goroutines here — 40ms didn’t work this time, no audio on the browser end and kept getting “GOING TO OVERFLOW PCM WINOD WBY 320” error. On doing 30ms or 40ms, I keep getting “error encoing frame opus: invalid argument”. not sure why the pcmframe is invalid? the framesize is used to chunk into frames, so thats why? — it doesn’t happen with 20ms. — OK with 40ms, it works but there’s the same noise in the end user speech, confirm this by writing end user speech to file
    1. OHHHH, when we change framesize the end user speech gets noisy, because we’re also changign the frame size used for decoding the incoming opus audio to pcm. that’s contorlled by the var frameSizeMs. How about we keep that at 20ms and change everything else to 40ms??? — actually that var is used in ae.Encode() too. we need to separate the framsize used for encoding as well as decoding. 
    2. try making pcm buffer’s and buf’s size= 20 — git error buffer too small, why tho? where is 40ms used such that it affects the RTP packet coming in, making it too big for the pcm buffer? — OHHH, ITS EBCAUSE I SET FRAMSIZE TO 20. that’s what framesizems. framsize = channels * frameSizeMs * sampleRate / 1000. reverted and just divided pcma nd buf sizes by 2 — THIS WORKED. but the idk resp time didn’t seem to change…4.65s (prob ~4s if flask were in prod?)
    3. with increasing framesize (40,60) latency kept reducing by 200ms for every 20ms framsizeMs increase. but at 80ms, latency increased slightly or stayed the same. 
    4. To avoid the noise in end user speech, it was critical to keep the size of pcm and buf buffers in the AudioEngine object initialization to 20ms. I did this by dividing by 2 or 3 or 4 (for 40, 60, 80).  Chanegd the pcm and buf sizes to 20
8. flesh out #4 in the timestamps to see which is the highest contributor — optimize with goroutines — see if we need to change the way data is sent from flask send as float array,etc
    1. 
9. Try removing all the logging statements. remember not to merge with the nologs branch (can delete it) since it won’t have the updated code and will overwrite the changes in the new branch

w/o logging + whisper-tiny + parallelized extractFloatArray (not a huge effect) ⇒ 4.26s for idk resp (3.345s for “running whisper inference” → audio heard at browser ie. total time minus network latency)

above but with whisper base ⇒ 4.26+500ms = 4.76

Production 

~~AFTER PUTTING FLASK SERVER IN PROD IDK RESP ⇒ 4.12s~~

~~tell me about aco plan resp ⇒ 3.98s~~

~~explain leg surgeries resp ⇒ 4.99s~~

Latency Timings with 40ms framesize (and prod environment) for idk = 4.80s — reduced by 200ms coz of 40ms framesize

1. whisper transcription = 1.084s
2. transcribed → sending req to Flask = 1.501s
3. req sent to flask → first audio resp received = 63ms
4. received resp → extracted float arrays → done encoding → started streaming = 556ms 
5. streaming start → audio heard at browser = 447ms — reduced by 200ms

trying 60ms framesize — now it’s 4.53!!!

at 80ms did latency increase?, ot’s 4.85s? now 4.55s, 4.64s

361ms for #5 with 60ms framesizems. but it’s 5.06 for idk resp 

1. whisper transcription = 1.096s
2. transcribed → sending req to Flask = 1.500s
3. req sent to flask → first audio resp received = 269ms — increased by 200ms!!! - why??
4. received resp → extracted float arrays → done encoding → started streaming = 567ms ~increased by 10ms 
5. streaming start → audio heard at browser = 361ms — reduced by 320ms!!

Latency timings - framesize 20ms, prod env — 4.83 for idk resp

1. whisper transcription = 1.041s
2. transcribed → sending req to Flask = 1.500s
3. req sent to flask → first audio resp received = 411ms — INCREASED BY 340ms now!!! - why??
4. received resp → extracted float arrays → done encoding → started streaming = 589ms ~increased by 30ms 
5. streaming start → audio heard at browser = 432ms

Latency timings - framesize 20ms, prod env — with debug logs for encoding. 4.79 for idk resp

1. whisper transcription = 1.092
2. transcribed → sending req to Flask = 1.501s
3. req sent to flask → first audio resp received = 269ms
4. received resp → extracted float arrays → done encoding → started streaming = 572ms
    1. received resp → before encoding = 547ms — INTERESTING
    2. encoding = 25ms 
5. streaming start → audio heard at browser = 380ms

INTERESTING — extract floatArray takes only 29ms. — although we need to atleast fix something here so that audio is not muffled and weird

“before extract floatarray” is printed after 578ms!!!

It’s the readline operation that takes 559ms

how to replace this?

This seems promising https://stackoverflow.com/questions/64638136/performance-issues-while-reading-a-file-line-by-line-with-bufio-newscanner

Basically, we could try 2 things — 1) ~~using readBytes instead of readString~~ and  2) b~~uffering the output~~ — we need to encode a complete pcm array, can’t do it partially — wait we COULD do it partially, right? just keep calling encode on parts of the array. but that will add up the 70ms encode function, and maybe it won’t make a diff in the end?

~~Using #1, we were able to reduce latency from 578ms to 260ms!~~ — this was for non-idk resp

~~wait it’s inconsistent. this time another trial gave us 425ms for #4. and 386ms for readbytes~~

~~trial 3, 250ms for #4. 228ms for reasbytes~~

~~trial 4 for idk resp, 677ms for #4. 618ms for readbytes~~

trial 5 for idk resp, 636ms for #4. 580ms for readbytes

OK so this didn’t work. readbytes doesn’t make much of a diff

Acc. to chatgpt, ioutil.ReadAll is faster. trying that. — 571ms for readAll, 626ms for #4
