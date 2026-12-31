import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Quote } from "@/components/Quote";
import { PomeloArt } from "@/components/PomeloArt";
import { currentlyReading } from "@/lib/books";
import { categories } from "@/lib/categories";
import { formatDate } from "@/lib/formatDate";
import styles from "@/styles/mosaic.module.css";

const GITHUB = "https://github.com/infinityp913";

const socials = [
  ["LinkedIn", "https://linkedin.com/in/ananth-preetham"],
  ["GitHub", GITHUB],
  ["X", "https://x.com/ananthp_"],
];

const linkClass =
  "inline-flex min-h-[44px] min-w-[44px] items-center text-ink underline decoration-faint underline-offset-[3px] hover:decoration-ink";

// Each block answers "what has he worked on?" from its closed rows alone.
const blocks = {
  agentic: [
    {
      name: "GraphRAG agent, Nike",
      project: "graphrag-agent-nike",
      line: "Answers analysts' market questions with cited sources",
      body: "Analysts ask market and competitive intelligence questions and get answers drawn from approved documents that are ingested often, each with its source.",
      tech: "LlamaIndex, AWS GraphRAG toolkit",
    },
    {
      name: "Pomelo",
      project: "pomelo",
      line: "Builds a course around what you already know",
      body: "A short chat finds the gap between what you know and what you want to learn. Pomelo plans the course around it, then writes each chapter when you reach it. On the web, iPhone and Android. Built with my brother Sid.",
      tech: "Claude API, Next.js, TypeScript, Supabase",
      links: [["Open Pomelo", "https://learnpomelo.com"]],
      art: <PomeloArt />,
    },
    {
      name: "Agentic GIS",
      project: "agentic-gis",
      line: "Street address in, bike lane plans out in 40 seconds",
      body: "An agent calls tools to map the bike network, find its gaps and draw a two-sheet plan set. That usually takes days. Built with my brother Sid.",
      tech: "Python, NetworkX, GeoPandas, OpenStreetMap",
      links: [["GitHub", "https://github.com/sid0913/agentic-gis"]],
      image: [
        "agentic-gis.png",
        1600,
        226,
        "Generated cross-section of a raised bike lane",
      ],
    },
  ],
  voice: [
    {
      name: "Matherium",
      project: "matherium",
      line: "Co-founder. F1 visa interview practice with 7,000 users",
      body: "Voice agents for F1 visa interview practice. Bootstrapped and profitable, with students practising 3 to 5 times a day. When checkout broke in India, they tried card after card rather than give up. This was an early sign of PMF.",
      more: "I built the ML system end to end: speech-to-text, the LLM and text-to-speech.",
      flow: ["Caller", "WebRTC in Go", "Speech-to-text", "LLM", "My own TTS"],
      links: [["Open Matherium", "https://matherium.org"]],
      notes: [
        [
          "Cutting voice agent latency",
          "/notes/reducing-voice-agent-latency-for-matherium",
        ],
        [
          "A burst of noise after speech",
          "/notes/fix-the-burst-of-noise-at-the-end-of-the-speech",
        ],
        ["Intros getting cut off", "/notes/intro-getting-slightly-cut-off"],
        ["Muffled audio", "/notes/muffled-ria-audio-extractfloatarray"],
      ],
    },
    {
      name: "WebRTC server in Go",
      project: "real-time-webrtc-audio-routing-server-for-voice-agents",
      line: "Peer-to-peer live audio between callers and models",
      body: "The infrastructure under our voice agents. It brokers each connection, starts a client for the call on demand and streams the audio through speech-to-text, with calls running concurrently.",
      tech: "Go, WebRTC, whisper.cpp",
      links: [
        ["GitHub", `${GITHUB}/voice-agent-webrtc-router`],
        [
          "Notes on latency",
          "/notes/reducing-voice-agent-latency-for-matherium",
        ],
      ],
    },
    {
      name: "Ria Voice",
      project: "ria-voice",
      line: "Customer service agents, with responses 25% faster",
      body: "Call agents for customer service, with a Shopify plugin. Integrating Mistral-7B and tuning Whisper.cpp cut response time by 25%.",
      tech: "Go, Whisper, Vosk, Haystack, Flask",
      links: [
        ["GitHub", "https://github.com/a13m-matherium/ria-voice-website"],
      ],
      image: [
        "ria-voice.png",
        1400,
        524,
        "Ria Voice's dashboard of documents the agent can use",
      ],
    },
    {
      name: "AI video avatars",
      project: "ai-avatars-for-customer-service",
      line: "Faces that moved in sync with the voice, in 2022",
      body: "Customer service agents you could video call. I trained the voice and helped design and train the GAN behind the faces. Customers wanted voice only, so we pivoted.",
      tech: "GAN, TTS, Whisper, Python",
    },
  ],
  production: [
    {
      name: "Computer vision ML pipeline in production, Nike",
      project: "computer-vision-ml-pipeline-in-production-nike",
      line: "Finds Nike shoes in marketing images, 10% more accurately",
      body: "I co-built the computer vision pipeline and the evaluation pipeline that measures it. Systematic experiments raised detection accuracy by 10%.",
      tech: "AWS SageMaker, Databricks, MLflow, Docker",
    },
    {
      name: "KPI data federation, Nike",
      project: "kpi-data-federation-nike",
      line: "One source of truth for reporting across platforms",
      body: "A reporting service that brings KPIs from separate platforms together, so teams work from the same numbers.",
    },
    {
      name: "Pompeii data pipeline",
      project: "pompeii-data-pipeline",
      line: "NLP extraction, with 100K+ records validated",
      body: "I led the team that built NLP to turn unstructured archaeological data into a database, and the pipeline that checks it. Part of a $250M Getty-funded project.",
      tech: "Python, NLP",
    },
  ],
  hardware: [
    {
      name: "GPU training server",
      project: "gpu-server",
      line: "Liquid-cooled, hand-built, and used to train our voice models",
      body: "We needed to train text-to-speech and voice-to-face networks for our AI avatars, and wanted to own the compute. I drew the cooling loop on paper and bent the hard tubes over candles. The $4K build paid for itself in cloud savings.",
      more: "I also set up the networking by hand, on Arch Linux and Nginx.",
      tech: "RTX 3070, 128GB RAM, Ryzen 5",
      image: [
        "gpu-server.webp",
        1200,
        900,
        "The finished server in its white case, with purple light glowing on the wall behind it",
      ],
    },
    {
      name: "VR headset for learning",
      project: "vr-headset-for-education",
      line: "Hand-tracked, from $300 of parts",
      body: "Built with my twin brother, when a HoloLens cost $3,500. I trained the hand-tracking networks and ran them on the headset, so you use your hands instead of controllers. The whiteboard app lets you draw with a finger.",
      tech: "Jetson Nano, Google Cardboard, Unreal Engine, CUDA, cuDNN, TFLite",
    },
  ],
  models: [
    {
      name: "Trained custom text-to-speech for voice agents",
      project: "text-to-speech-model",
      line: "Designed and trained on a GPU server I built",
      body: "I designed and trained my own TTS model. The server is liquid-cooled and built by hand.",
      tech: "Tacotron, WaveGlow, HiFi-GAN, CUDA",
    },
    {
      name: "Product naming, Nike",
      project: "product-naming-nike",
      line: "A seq2seq model behind 50K+ product names a year",
      body: "I designed an encoder-decoder with attention, and the pipeline around it, to automate naming products on Nike.com.",
      tech: "BERT, TensorFlow, Keras",
    },
    {
      name: "Persona avatars, Qwen 3.5 (2B)",
      project: "persona-avatars-qwen-3-5-2b",
      line: "Fine-tuned to text like me, with friends next",
      body: "Digital avatars that reply the way a person would. I trained a LoRA adapter on my own messages, then compared it blind against the base model. Training and inference run on my own GPU.",
      tech: "Qwen 3.5 2B, LoRA, Unsloth, PyTorch",
      links: [["Post on X", "https://x.com/ananthp_/status/2113907846840832041"]],
    },
    {
      name: "ESM2 on ProteinGym",
      project: "esm2-on-proteingym",
      line: "Protein mutations scored against lab results",
      body: "I ran the 650M-parameter protein language model on two lab datasets. On the yeast protein its scores reached a 0.547 Spearman correlation with the measurements. I then ranked all 1,180 single mutations of a human protein, shown here.",
      tech: "PyTorch, Hugging Face, ESM2 650M",
      links: [
        ["Reproduction", "/notes/proteingym-reproduction-with-esm2-650m"],
        [
          "Ranking",
          "/notes/ranking-all-possible-mutations-of-a-protein-using-esm2-650m-by-fitness",
        ],
      ],
      image: [
        "esm2-heatmap.webp",
        1095,
        545,
        "Heatmap of ESM2 scores for every single mutation of the TNKS2 protein",
      ],
    },
    {
      name: "I-JEPA from scratch",
      project: "i-jepa",
      line: "A vision model that learns by predicting what's hidden",
      body: "Meta AI's paper, rebuilt in PyTorch. It learns by predicting hidden parts of an image as representations instead of pixels.",
      tech: "PyTorch, ViT, self-supervised learning",
      links: [["GitHub", `${GITHUB}/i-jepa`]],
    },
  ],
  fullstack: [
    {
      name: "Tharros lab software",
      project: "tarp-field",
      line: "Trench photos to 3D models, with 70%+ better turnaround",
      body: "I spent two summers on site at a Roman-Carthaginian city in Sardinia, working in the lab, where I automated the slow part. 150+ trenches went from photo to 3D model to printable sheet.",
      tech: "Python, FastAPI, React, TypeScript, CloudComPy, QGIS",
      links: [
        ["TARP Field", `${GITHUB}/tarp-field`],
        ["TARP Lab", `${GITHUB}/tarp-lab`],
      ],
      image: [
        "tarp-pipeline-03-3d-model.webp",
        828,
        572,
        "3D mesh of an excavated trench",
      ],
    },
    {
      name: "Pompeii art map",
      project: "pompeii-artistic-landscape-project",
      line: "Explore the city's artwork by where it was found",
      body: "I led the team that shipped the app for a $250M Getty-funded project, working with archaeologists at UMass Amherst and NYU.",
      tech: "Gatsby, React, Node.js",
      links: [["Explore the map", "https://palp-art.netlify.app/start/"]],
      image: [
        "palp.png",
        1200,
        916,
        "Map of Pompeii artwork findspots above a fresco gallery",
      ],
    },
    {
      name: "HabitTracker",
      project: "habittracker",
      line: "iPhone app with an interactive home screen widget",
      body: "Track one habit and see your streak on the home screen. You can log a day without opening the app.",
      tech: "Swift, SwiftUI, WidgetKit",
      links: [["GitHub", `${GITHUB}/habit-tracker`]],
      image: [
        "habit-tracker.png",
        700,
        1516,
        "HabitTracker showing a 9-day streak",
      ],
    },
    {
      name: "Street Image Stitcher",
      project: "street-image-stitcher",
      line: "Street View screenshots into one long street",
      body: "Planners in Mumbai and Boston told me about a manual step in their building reports. I tried 14 stitching approaches before one worked.",
      tech: "Next.js, FastAPI, NumPy, PIL",
      links: [["GitHub", `${GITHUB}/street-image-stitcher`]],
      image: [
        "street-stitcher.jpg",
        1600,
        142,
        "A stitched panorama of storefronts",
      ],
    },
  ],
};

const experience = [
  ["Pomelo", "Co-founder", "2026"],
  ["Nike", "ML engineer", "2024 to 2026"],
  ["Tharros Project", "Software engineer", "2025"],
  ["Matherium", "Co-founder", "2019 to 2025"],
  ["Pompeii Project", "Lead software engineer", "2019 to 2022"],
  ["Nike", "ML engineer intern", "2021"],
  ["Fidelity", "Software engineer intern", "2020"],
];

function Ext({ href, children, className }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

function Row({ name, project, line, body, more, flow, tech, links = [], notes, image, art }) {
  const [src, width, height, alt] = image ?? [];
  return (
    <details name="home" className={styles.row}>
      <summary>
        <span className="min-w-0 flex-1">
          <h3>{name}</h3>
          <span className={styles.line}>{line}</span>
        </span>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 2v12M2 8h12" />
        </svg>
      </summary>
      <div className={styles.more}>
        {art && <div className={`${styles.art} ${styles.mint}`}>{art}</div>}
        {image && (
          <Image
            src={`/projects/${src}`}
            alt={alt}
            width={width}
            height={height}
            sizes="(max-width: 900px) 100vw, 400px"
          />
        )}
        <p>{body}</p>
        {more && <p>{more}</p>}
        {flow && (
          <ol className={styles.flow} aria-label="How a call flows">
            {flow.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {tech && <p className="text-muted">{tech}</p>}
        <p className="flex flex-wrap gap-x-5">
          {links.map(([label, href]) =>
            href.startsWith("/") ? (
              <Link key={href} href={href} className={linkClass}>
                {label}
              </Link>
            ) : (
              <Ext key={href} href={href} className={linkClass}>
                {label}
              </Ext>
            ),
          )}
          <Link
            href={`/projects#${project}`}
            aria-label={`Project details: ${name}`}
            className={linkClass}
          >
            Project details
          </Link>
        </p>
        {notes && (
          <div>
            <p className="text-muted">Notes from building it</p>
            <ul>
              {notes.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className={linkClass}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

function Block({ id }) {
  return (
    <section className={styles.block} aria-labelledby={id}>
      <h2 id={id} className={styles.heading}>
        <Link href={`/projects#${id}`}>{categories[id]}</Link>
      </h2>
      {blocks[id].map((item) => (
        <Row key={item.name} {...item} />
      ))}
    </section>
  );
}

export default function Home({ latestNotes = [] }) {
  return (
    <>
      <Head>
        <title>Ananth Preetham</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Ananth Preetham builds voice AI, AI agents and the machine learning behind them. Previously an ML engineer at Nike and co-founder of Matherium and Pomelo."
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        title="Ananth Preetham"
        aside={
          <div className="space-y-3">
            <p className="text-lg leading-snug text-ink">
              I build voice AI, AI agents and the machine learning behind them.
            </p>
            <p className="leading-snug">
              Previously an ML engineer at Nike. Co-founded Matherium, a voice AI
              company that reached 7,000 users, and Pomelo, an AI app for
              learning.
            </p>
            <p className="leading-snug">
              Making things with my twin brother,{" "}
              <Ext href="https://sidpreetham.vercel.app">Sid</Ext>, since we
              were 11.
            </p>
            <p className="flex flex-wrap gap-x-4">
              {socials.map(([name, href]) => (
                <Ext key={name} href={href} className={linkClass}>
                  {name}
                </Ext>
              ))}
            </p>
            <Quote color="meadow" by="Steve Jobs">
              You can&apos;t connect the dots looking forward; you can only
              connect them looking backwards.
            </Quote>
          </div>
        }
      >
        <div className={styles.blocks}>
          <div className={styles.pair}>
            <Block id="voice" />
            <section
              className={`${styles.block} ${styles.sky}`}
              aria-labelledby="persevering"
            >
              <h2 id="persevering" className={styles.heading}>
                Persevering
              </h2>
              <figure className="mt-2 text-ink">
                <blockquote className={styles.big}>
                  <Ext
                    href="https://www.youtube.com/watch?v=A_u9Hc0Yg1o"
                    className="underline decoration-faint underline-offset-4 hover:decoration-ink"
                  >
                    There&apos;s some good in this world, Mr. Frodo, and it&apos;s
                    worth fighting for.
                  </Ext>
                </blockquote>
                <figcaption className="mt-2 text-sm">
                  Sam to Frodo, The Lord of the Rings: The Two Towers
                </figcaption>
              </figure>
            </section>
          </div>
          <div className={styles.pair}>
            <Block id="agentic" />
            {latestNotes.length > 0 && (
              <section className={styles.block} aria-labelledby="notes">
                <h2 id="notes" className={styles.heading}>
                  <Link href="/notes">Latest notes</Link>
                </h2>
                <ul>
                  {latestNotes.map((note) => (
                    <li key={note.slug}>
                      <Link
                        href={`/notes/${note.slug}`}
                        className="flex min-h-[44px] items-center justify-between gap-3 hover:text-ink"
                      >
                        {note.title}
                        {note.date && (
                          <time
                            dateTime={note.date}
                            className="shrink-0 text-sm text-muted"
                          >
                            {formatDate(note.date)}
                          </time>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div className={styles.pair}>
            <Block id="production" />
            <Block id="hardware" />
          </div>
          <Block id="models" />
          <Block id="fullstack" />
          <section className={styles.block} aria-labelledby="experience">
            <h2 id="experience" className={styles.heading}>
              <Link href="/work">Where I&apos;ve worked</Link>
            </h2>
            <ul className={styles.jobs}>
              {experience.map(([place, role, when]) => (
                <li key={place + when}>
                  <span>
                    <strong>{place}</strong> {role}
                  </span>
                  <span>{when}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className={`${styles.blocks} mt-6`}>
          <section className={styles.photo} aria-labelledby="now">
            <div className={`${styles.art} ${styles.mint}`}>
              <PomeloArt />
            </div>
            <h2 id="now" className={styles.heading}>
              <Link href="/projects#pomelo">The learning app I co-founded</Link>
            </h2>
          </section>
          <section className={styles.photo} aria-labelledby="server">
            <div className={styles.art}>
              <Image
                src="/projects/gpu-server.webp"
                alt="My GPU server glowing purple in its case"
                fill
                sizes="(max-width: 900px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <h2 id="server" className={styles.heading}>
              <Link href="/projects#gpu-server">
                The computer I built to train on
              </Link>
            </h2>
          </section>
          <section
            className={`${styles.photo} ${styles.shelf}`}
            aria-labelledby="reading"
          >
            <ul>
              {currentlyReading.map((book) => (
                <li key={book.title}>{book.title}</li>
              ))}
            </ul>
            <h2 id="reading" className={styles.heading}>
              <Link href="/books">What I&apos;m reading</Link>
            </h2>
          </section>
          <section
            className={`${styles.block} ${styles.meadow} ${styles.wide}`}
            aria-labelledby="myself"
          >
            <h2 id="myself" className={styles.heading}>
              Notes to myself
            </h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-ink marker:text-ink">
              <li>
                There&apos;s always{" "}
                <Ext href="https://youtu.be/xaTmv67WpRM?t=599">a gap</Ext>{" "}
                between a stimulus and your response.
              </li>
              <li>
                Your{" "}
                <Ext href="https://www.amazon.com/Mans-Search-Meaning-Viktor-Frankl/dp/080701429X">
                  last human freedom
                </Ext>{" "}
                is to choose your attitude in any given set of circumstances.
              </li>
              <li>Don&apos;t lose the power to see the good in people.</li>
              <li>
                You just can&apos;t beat the person who never gives up. - Babe
                Ruth
              </li>
              <li>The secret is Grit.</li>
            </ol>
          </section>
        </div>
      </PageShell>
    </>
  );
}

export async function getStaticProps() {
  const { getAllNotes, toSummary } = await import("@/lib/notes");
  return { props: { latestNotes: getAllNotes().slice(0, 4).map(toSummary) } };
}
