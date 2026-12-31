import Head from "next/head";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { Quote } from "@/components/Quote";
import styles from "@/styles/mosaic.module.css";

export default function WorkPage() {
  return (
    <>
      <Head>
        <title>Work | Ananth Preetham</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Where Ananth Preetham has worked: Pomelo, Nike, Matherium, the Tharros and Pompeii archaeology projects, and Fidelity."
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        title="My work"
        aside={
          <>
            <p>Entrepreneur, ML and Software Engineer.</p>
            <Quote color="forest" by="Babe Ruth">
              You just can&apos;t beat the person who never gives up.
            </Quote>
          </>
        }
      >
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>Pomelo</h2>
            <p className="mt-1 text-muted">
              Co-Founder, Feb 2026 - Dec 2026
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Co-founded{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://learnpomelo.com"
              >
                Pomelo
              </a>
              , an AI app for learning.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Matherium: AI Voice Agents for F1 Visa Interview Prep
            </h2>
            <p className="mt-1 text-muted">
              Co-Founder, May 2024 - Jun 2025
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Built an{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://matherium.org"
              >
                AI mock F1 visa interviewer
              </a>{" "}
              using voice AI for prospective international students coming to
              the US.
            </li>
            <li>
              Bootstrapped and profitable: 7,000+ users and 7,000+ mock
              interviews, with students practicing 3–5 times a day.
            </li>
            <li>
              Real-time voice pipeline: Whisper (STT), Mistral-7B + Haystack
              prompted as a consular officer, and a custom TTS layer with Vosk
              for ASR.
            </li>
            <li>
              Payments were broken for people in India and students would try
              paying with multiple cards (from their parents) to pay for our
              tool. That&apos;s when we knew we had product market fit.
            </li>
            <li>
              Set up networking and databases. Trained neural networks and ran
              inference tests.
            </li>
            <li>Designed and built our Next.js app and landing page.</li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>Nike</h2>
            <p className="mt-1 text-muted">
              ML Engineer, Oct 2024 - Jul 2026
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Drove data federation across platforms for a single-truth KPI
              reporting service.
            </li>
            <li>
              Worked on a GraphRAG agent to enable analysts to query market and
              competitive intelligence questions and get source-cited answers
              from frequently ingested, approved documents and sources. Used
              LlamaIndex and AWS GraphRAG toolkit.
            </li>
            <li>
              Worked on Computer Vision ML infrastructure using AWS SageMaker,
              Docker, Databricks, and MLflow.
            </li>
            <li>
              Improved product detection algorithm accuracy by 10% through
              systematic MLflow experimentation.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Tharros Archaeological Research Project
            </h2>
            <p className="mt-1 text-muted">
              Software Engineer (Photogrammetry and Volumetrics), Jun - Jul 2025
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Automated manual photogrammetry and volumetric visualization
              processes of 150+ Roman/Punic excavation trenches in Sardinia,
              Italy.
            </li>
            <li>
              Built an end-to-end automated workflow from photographs from
              trenches to 3D models generated using CloudCompare, Blender, and
              Metashape.
            </li>
            <li>Increased turnaround time by 70%+.</li>
            <li>Enabled parallelization of processes.</li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Matherium: AI Voice Agents for Customer Service
            </h2>
            <p className="mt-1 text-muted">
              Co-Founder, Jan 2023 - May 2024
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Built call agents for customer service by hacking up a Go server
              to orchestrate MediaStreams between Whisper (STT), Vosk (ASR),
              TransformerTTS (TTS), Haystack and a basic Language Model.
            </li>
            <li>
              Integrated Mistral-7B and tuned Whisper.cpp, cutting response
              time by 25%.
            </li>
            <li>Built a Shopify plugin for the voice agent.</li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Matherium: Interactive AI Video Avatars for Customer Service
            </h2>
            <p className="mt-1 text-muted">
              Co-Founder, Feb 2022 - Jan 2023
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Designed and trained a TTS model. Used Whisper for STT. Helped
              design and train the Deepfake GAN model for AI avatars. Created an
              early MVP to demonstrate the idea to customers.
            </li>
            <li>
              Built a custom liquid-cooled GPU server to train our TTS and
              voice-to-face models on our own compute.
            </li>
            <li>Pivoted to voice-only agents based on user feedback.</li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Pompeii Artistic Landscape Project
            </h2>
            <p className="mt-1 text-muted">
              Lead Software Engineer, Sep 2021 - Oct 2022
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              At{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://main--palp-art.netlify.app/"
              >
                PALP
              </a>
              , I managed a technical team to develop NLP for data extraction to
              support a $250M Getty-funded Pompeii Modeling project.
            </li>
            <li>
              Built a Data Validation pipeline to verify 100K+ complex data
              records with varying structure.
            </li>
            <li>
              Shipped a Gatsby + React + Node App to encapsulate the complex
              project in a UX friendly product.
            </li>
            <li>
              Worked collaboratively with stakeholders to resolve technical
              roadblocks.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>Nike</h2>
            <p className="mt-1 text-muted">
              Machine Learning Engineer, Jun 2021 - Aug 2021
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              At{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://nike.com"
              >
                Nike
              </a>
              , I designed and Implemented an ML pipeline to automate the
              creation of 50K+ product names/year on Nike.com
            </li>
            <li>
              Developed a Seq2Seq Encoder-Decoder Model, with an Attention head
              using BERT + Tensorflow, Keras libraries.
            </li>
            <li>
              Presented findings and recommendations to stakeholders through
              detailed reports and visualizations, driving data-driven decision
              making.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>Fidelity Investments</h2>
            <p className="mt-1 text-muted">
              Software Engineer (Full Stack), Jun 2020 - Aug 2020
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              At{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://fidelity.com"
              >
                Fidelity Investments
              </a>
              , I accelerated Fidelity&apos;s transition to a new Cloud platform
              by resolving performance bottlenecks through advanced CICD
              pipelines; improved deployment efficiency by 40% and reduced
              downtime by 25%.
            </li>
            <li>
              Launched team efforts to implement SSO in the migrated Cloud
              platform for 3 core web apps via Agile.
            </li>
            <li>
              Led every stage of a Software Development Life Cycle for web
              features including planning, implementing, testing, reviewing,
              deploying and maintaining.
            </li>
            <li>
              Participated in agile development methodologies, code reviews,
              source control management, build processes, testing, and actively
              engaging in daily stand-up meetings and sprint planning sessions.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>Matherium VR</h2>
            <p className="mt-1 text-muted">
              Co-founder and Software Engineer, Sep 2019 - May 2021
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Built a prototype for a VR headset with a Jetson Nano, lenses,
              Unreal Engine and TensorRT.
            </li>
            <li>
              Developed Computer Vision neural nets for embedded systems
              (TFLite/LiteRT) to use hands to control the interface.
            </li>
            <li>
              Implemented a Whiteboard app with the ability to draw +
              Educational content.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Computer Science @ University of Massachusetts Amherst
            </h2>
            <p className="mt-1 text-muted">
              Teaching Assistant, Jan 2020 - May 2020
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Led discussion sections for 120+ CS sophomores and juniors the
              fundamentals of good programming methodologies including
              Memoization and Dynamic Programming.
            </li>
          </ul>
        </article>
        <article className={`${styles.tile} ${styles.split}`}>
          <div>
            <h2 className={styles.heading}>
              Pompeii Artistic Landscape Project
            </h2>
            <p className="mt-1 text-muted">
              NLP Research Assistant, Feb 2019 - Sep 2021
            </p>
          </div>
          <ul className="leading-relaxed list-disc pl-5 space-y-1.5 marker:text-faint">
            <li>
              Developed NLP algorithms to extract from unstructured data to
              contribute to a database for the digital mapping of Pompeii for a
              $250M Getty-funded project, the{" "}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href="https://palp.p-lod.umasscreate.net/"
              >
                Pompeii Artistic Landscape Project
              </a>
              .
            </li>
          </ul>
        </article>
      </PageShell>
    </>
  );
}
