import Head from "next/head";
import Image from "next/image";
import { PageShell } from "@/components/PageShell";
import { Quote } from "@/components/Quote";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categories } from "@/lib/categories";
import { Chevron } from "@/components/Chevron";
import { PomeloArt } from "@/components/PomeloArt";
import styles from "@/styles/mosaic.module.css";

const projects = [
  {
    title: "GraphRAG Agent, Nike",
    category: "agentic",
    year: 2026,
    when: "2024 to 2026",
    description:
      "An agent that lets analysts ask market and competitive intelligence questions and get source-cited answers from approved documents that are ingested often.",
    tech: ["LlamaIndex", "AWS GraphRAG toolkit"],
  },
  {
    title: "Matherium",
    category: "voice",
    year: 2025,
    when: "2024 to 2025",
    description:
      "The voice AI company I co-founded: voice agents for F1 visa interview practice. Bootstrapped and profitable, with 7,000 users and students practising 3 to 5 times a day. I built the ML system end to end: speech-to-text, the LLM and text-to-speech.",
    tech: [
      "Whisper",
      "Mistral-7B",
      "Haystack",
      "TTS",
      "Go",
      "WebRTC",
      "Next.js",
    ],
    link: "https://matherium.org",
  },
  {
    title: "Computer Vision ML Pipeline in Production, Nike",
    category: "production",
    year: 2026,
    when: "2024 to 2026",
    description:
      "A computer vision pipeline that identifies Nike shoes in marketing images, with an evaluation pipeline to measure it. Co-built. Systematic MLflow experiments raised detection accuracy by 10%.",
    tech: ["AWS SageMaker", "Databricks", "MLflow", "Docker"],
  },
  {
    title: "KPI Data Federation, Nike",
    category: "production",
    year: 2026,
    when: "2024 to 2026",
    description:
      "A reporting service that brings KPIs from separate platforms together, so there is a single source of truth.",
    tech: [],
  },
  {
    title: "Pompeii Data Pipeline",
    category: "production",
    year: 2022,
    when: "2019 to 2022",
    description:
      "NLP that extracts structured records from unstructured archaeological data, and a validation pipeline that checked 100K+ of them. Part of a $250M Getty-funded project to map Pompeii.",
    tech: ["Python", "NLP"],
  },
  {
    title: "Persona Avatars, Qwen 3.5 (2B)",
    category: "models",
    year: 2026,
    description:
      "Digital avatars that text like a real person, starting with me and with friends next. I fine-tuned Qwen 3.5 2B with a LoRA adapter on about 940 examples from my own messages, then compared it blind against the base model. The first version fell short, so I'm rebuilding the dataset around one-to-one chats. Training and inference run on my own RTX 3070.",
    tech: ["Qwen 3.5 2B", "LoRA", "Unsloth", "PyTorch"],
    link: "https://x.com/ananthp_/status/2113907846840832041",
  },
  {
    title: "ESM2 on ProteinGym",
    category: "models",
    year: 2026,
    description: (
      <>
        Scored protein mutations with the ESM2 650M language model on two lab
        datasets. On the yeast protein, the scores reached a 0.547 Spearman
        correlation with the lab measurements. I wrote up{" "}
        <Link
          href="/notes/proteingym-reproduction-with-esm2-650m"
          className="underline hover:text-ink transition-colors"
        >
          the reproduction
        </Link>{" "}
        and{" "}
        <Link
          href="/notes/ranking-all-possible-mutations-of-a-protein-using-esm2-650m-by-fitness"
          className="underline hover:text-ink transition-colors"
        >
          ranking all 1,180 single mutations of a human protein
        </Link>
        .
      </>
    ),
    tech: ["PyTorch", "Hugging Face", "ESM2 650M"],
    image: {
      src: "/projects/esm2-heatmap.webp",
      alt: "Heatmap of ESM2 scores for every single mutation of the TNKS2 protein",
      width: 1095,
      height: 545,
    },
  },
  {
    title: "Text-to-Speech Model",
    category: "models",
    year: 2023,
    when: "2022 to 2023",
    description:
      "I designed and trained my own TTS model for Matherium's avatars and voice agents on a GPU server I built.",
    tech: ["Tacotron", "WaveGlow", "HiFi-GAN", "CUDA"],
  },
  {
    title: "Product Naming, Nike",
    category: "models",
    year: 2021,
    description:
      "A seq2seq encoder-decoder with attention, and the pipeline around it, to automate writing 50K+ product names a year for Nike.com.",
    tech: ["BERT", "TensorFlow", "Keras"],
  },
  {
    title: "Pomelo",
    category: "agentic",
    year: 2026,
    description:
      "AI-generated courses built around what you already know, not a MOOC catalog or a chat tool. A short qualifying chat identifies your background and target gap, Claude drafts a tailored chapter plan, and each chapter is generated on demand with formatted text, typeset LaTeX math, and optional video, plus a persistent per-chapter Q&A chat. Built with my brother Sid.",
    tech: [
      "Next.js",
      "TypeScript",
      "Supabase",
      "Claude API",
      "Tailwind CSS",
      "KaTeX",
    ],
    link: "https://learnpomelo.com",
    art: <PomeloArt />,
  },
  {
    title: "TARP Field",
    category: "fullstack",
    year: 2026,
    description: (
      <>
        One of two repos powering an automation pipeline that lets nontechnical
        archaeologists turn raw drone photos into 3D models and research sheets,
        built for the{" "}
        <a
          href="https://air.ht.lu.se/s/tharros/page/home"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          Tharros Archaeological Research Project
        </a>{" "}
        in Sardinia, Italy. TARP Field runs on-site: a kanban-style dashboard
        tracks each photo job from capture through preliminary Metashape
        alignment and handoff to the lab. Job status pushes to Google Sheets
        every 5 minutes to stay in sync with{" "}
        <a
          href="https://github.com/infinityp913/tarp-lab"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          TARP Lab
        </a>
        , and misnamed job folders get flagged before anything goes missing.
      </>
    ),
    tech: [
      "Python",
      "FastAPI",
      "React",
      "TypeScript",
      "Google Sheets API",
      "dnd-kit",
      "Vite",
    ],
    link: "https://github.com/infinityp913/tarp-field",
  },
  {
    title: "TARP Lab",
    category: "fullstack",
    year: 2026,
    description: (
      <>
        The other half of the pipeline: TARP Lab picks up jobs handed off from{" "}
        <a
          href="https://github.com/infinityp913/tarp-field"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          TARP Field
        </a>{" "}
        and turns them into finished 3D models and SU (stratigraphic unit)
        research sheets, all from a kanban dashboard, no command line or GIS
        experience required. Each job moves through 5 pipeline stages, and each
        unit through its own volumetrics pipeline (align → mesh → volume → SU
        sheet PDF). One click runs Metashape alignment, Poisson mesh
        reconstruction (CloudComPy), or georeferenced PDF generation (QGIS).
        Synced with Google Sheets so the Field and Lab machines share one source
        of truth.
      </>
    ),
    tech: [
      "Python",
      "FastAPI",
      "React",
      "TypeScript",
      "CloudComPy",
      "QGIS",
      "Google Sheets API",
      "dnd-kit",
      "Vite",
    ],
    link: "https://github.com/infinityp913/tarp-lab",
    pipeline: {
      caption: "Raw field photo to publication-ready SU sheet PDF",
      steps: [
        {
          step: "01",
          label: "Field capture",
          caption: "Drone photos and GCP markers on site at Tharros, Sardinia.",
          image: {
            src: "/projects/tarp-pipeline-01-field-capture.webp",
            alt: "Archaeologists excavating a trench at the Tharros dig site in Sardinia, with GCP marker balls placed around the trench",
            width: 828,
            height: 1104,
          },
        },
        {
          step: "02",
          label: "Dashboard",
          caption:
            "The TARP Lab dashboard converts field photos into 3D models and SU documentation for each excavated unit.",
          image: {
            src: "/projects/tarp-pipeline-02-dashboard.webp",
            alt: "TARP Lab kanban dashboard showing photogrammetry jobs sorted into pipeline-stage columns",
            width: 828,
            height: 548,
          },
        },
        {
          step: "03",
          label: "3D volume model",
          caption:
            "Poisson-reconstructed OBJ mesh with 3D and 2.5D volumes (1.1M vertices).",
          image: {
            src: "/projects/tarp-pipeline-03-3d-model.webp",
            alt: "Poisson-reconstructed 3D mesh of an excavated trench viewed in a modeling application, showing 1.1 million vertices",
            width: 828,
            height: 572,
          },
        },
        {
          step: "04",
          label: "SU sheet PDF",
          caption:
            "Georeferenced orthophoto, DEM, and site context map, publication ready.",
          image: {
            src: "/projects/tarp-pipeline-04-su-sheet.webp",
            alt: "Publication-ready SU sheet PDF for Tharros Trench 17000, showing an orthophoto, digital elevation model, and site context map",
            width: 828,
            height: 493,
          },
        },
      ],
    },
  },
  {
    title: "Street Image Stitcher",
    category: "fullstack",
    year: 2026,
    description:
      "A web app that stitches Google Street View screenshots into a full-width street elevation panorama, automating a manual step in urban planners' building inception reports. Idea came from conversations with urban planners in Mumbai and Boston. Tried 14 stitching approaches before landing on a PIL pipeline with luminance normalization and sigmoid cross-fade blending. Next.js frontend with drag-to-reorder image sequencing, FastAPI backend.",
    tech: ["Next.js", "FastAPI", "Python", "PIL", "NumPy", "Vercel Blob"],
    link: "https://github.com/infinityp913/street-image-stitcher",
    image: {
      src: "/projects/street-stitcher.jpg",
      alt: "A stitched street elevation panorama of storefronts, produced from Google Street View screenshots",
      width: 1600,
      height: 142,
    },
  },
  {
    title: "I-JEPA",
    category: "models",
    year: 2026,
    description: (
      <>
        A from-scratch PyTorch implementation of{" "}
        <a
          href="https://arxiv.org/abs/2301.08243"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          I-JEPA
        </a>{" "}
        (Assran et al., Meta AI 2023), a self-supervised vision model that
        learns by predicting in representation space instead of reconstructing
        pixels. ViT backbone with a context encoder, EMA target encoder, and a
        predictor. Cut training time by parallelizing embedding generation and
        using mixed precision. Currently exploring RoPE embeddings and the Muon
        optimizer for further speedups.
      </>
    ),
    tech: ["PyTorch", "Python", "ViT", "Self-Supervised Learning"],
    link: "https://github.com/infinityp913/i-jepa",
  },
  {
    title: "AppFiller",
    category: "agentic",
    year: 2026,
    description: (
      <>
        A browser extension that autofills job and accelerator applications
        using your profile and your own Claude API key. Add your profile once,
        fill any form in seconds, in Job mode (personal profile) or Accelerator
        mode (personal + startup profile). It scans every frame for fillable
        fields, including shadow DOM and cross-origin iframes, sends them to
        Claude with your profile as context, and writes the answers back using
        native input setters so React, Vue, and other frameworks register the
        change.
      </>
    ),
    tech: [
      "TypeScript",
      "Safari",
      "Chrome",
      "Claude Opus 4.7",
      "Anthropic API",
      "Bun",
    ],
    link: "https://github.com/infinityp913/application-filler",
  },
  {
    title: "Agentic GIS",
    category: "agentic",
    year: 2026,
    description:
      "AI-powered pipeline that automates planset creation for urban bike lane infrastructure. Takes a street address and produces a 2-sheet PDF with gap analysis and plan drawings in under 40 seconds — collapsing what typically takes days into minutes. Uses NetworkX for topology-based connectivity gap detection, GeoPandas for map visualization, and Claude vision for generating engineering documents (cross-sections, construction notes, specs, quantity estimates). Built with my brother Sid.",
    tech: [
      "Python",
      "Claude",
      "NetworkX",
      "GeoPandas",
      "OpenStreetMap",
      "ReportLab",
    ],
    link: "https://github.com/sid0913/agentic-gis",
    image: {
      src: "/projects/agentic-gis.png",
      alt: "Auto-generated bike lane cross-section diagram showing sidewalk, raised bike lane, flex-post separator, and travel lane widths",
      width: 1600,
      height: 226,
    },
  },
  {
    title: "HabitTracker",
    category: "fullstack",
    year: 2026,
    description:
      "A minimal iPhone habit tracker with a home screen widget. Track one habit, see your streak — that's it. Built with Swift and WidgetKit: a small widget shows the streak count, a medium widget has interactive check/X buttons via AppIntents. Daily notifications with inline actions, a configurable start date to preserve existing streaks, and all data stored in a shared App Group so the widget and app stay in sync.",
    tech: ["Swift", "SwiftUI", "WidgetKit", "AppIntents", "iOS 17"],
    link: "https://github.com/infinityp913/habit-tracker",
    image: {
      src: "/projects/habit-tracker.png",
      alt: 'HabitTracker home screen showing a 9-day streak for "Avoid social media" with Done and Missed buttons',
      width: 700,
      height: 1516,
    },
  },
  {
    title: "Personal Website",
    category: "fullstack",
    year: 2023,
    description:
      "This site — a personal portfolio built with Next.js 13 (Pages Router), React 18, and Tailwind CSS. Deployed on Vercel. Inspired by Lee Robinson's website.",
    tech: ["Next.js", "React", "Tailwind CSS", "Vercel"],
    link: "https://github.com/infinityp913/ananthp",
  },
  {
    title: "CloudCompare Automation for Archaeological Volumetrics",
    category: "fullstack",
    year: 2025,
    description: (
      <>
        Built in Sardinia, Italy as part of the Tharros Archaeological Research
        project. A script to automate volumetric generation for excavated
        stratigraphic units (SUs) using CloudCompare processes, producing 3D
        objects viewable from all angles for post-excavation analysis and record
        keeping. Collaborated with the University of Cincinnati. Output is
        archived on{" "}
        <a
          href="https://air.ht.lu.se/s/tharros/page/home"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-ink transition-colors"
        >
          A.I.R.
        </a>
        , a visual archival platform for archaeological projects built by Paola
        Derudas at Lund University.
      </>
    ),
    tech: ["Python", "CloudCompare", "3D Volumetrics", "Archaeology"],
    link: "https://github.com/infinityp913/cloudcomparescript",
  },
  {
    title: "Real-Time WebRTC Audio Routing Server for Voice Agents",
    category: "voice",
    year: 2023,
    description:
      "A concurrent Go server that brokers real-time WebRTC connections between browser clients and on-demand server clients, routing audio streams through Speech-to-Text. The backbone infrastructure for Ria Voice.",
    tech: ["Go", "WebRTC", "Speech-to-Text", "MediaStreams"],
    link: "https://github.com/infinityp913/voice-agent-webrtc-router",
  },
  {
    title: "Ria Voice",
    category: "voice",
    year: 2023,
    description:
      "Voice agents for customer service — hacked together Vosk for ASR, a custom TTS pipeline (Tacotron / WaveGlow / HiFi-GAN) and Whisper for STT, all orchestrated by a concurrent Go server across multiple MediaStreams. Integrated Mistral-7B and tuned Whisper.cpp, cutting response time by 25%.",
    tech: [
      "Go",
      "WebRTC",
      "Whisper",
      "Next.js",
      "React",
      "Flask",
      "Nginx",
      "TTS",
      "Mistral-7B",
    ],
    link: "https://github.com/a13m-matherium/ria-voice-website",
    image: {
      src: "/projects/ria-voice.png",
      alt: "Ria Voice's Documents dashboard listing uploaded PDFs the voice agent can reference",
      width: 1400,
      height: 524,
    },
  },
  {
    title: "AI Avatars for Customer Service",
    category: "voice",
    year: 2022,
    description:
      "Interactive AI avatars whose faces move in sync with a voice agent's audio — think voice agent + a deepfake video model driven by speech. Designed and trained a custom TTS model, co-designed the lip-sync GAN. Pivoted to voice-only agents based on user feedback.",
    tech: ["GAN", "TTS", "Whisper", "Python", "Deepfake"],
  },
  {
    title: "Pompeii Artistic Landscape Project",
    category: "fullstack",
    year: 2022,
    description:
      "A map-based exploration of the artistic and geographical history of Pompeii. Built in collaboration with Dr. Eric Poehler (UMass Amherst) and Sebastian Heath (NYU) to visualize PALP's archaeological data.",
    tech: ["Gatsby", "React", "Node.js", "NLP"],
    link: "https://palp-art.netlify.app/start/",
    image: {
      src: "/projects/palp.png",
      alt: "PALP's interactive map of Pompeii artwork findspots alongside a gallery of fresco photographs",
      width: 1200,
      height: 916,
    },
  },
  {
    title: "GPU Server",
    category: "hardware",
    year: 2021,
    description:
      "A custom liquid-cooled server for training the text-to-speech and voice-to-face networks behind our AI avatars, so we could own our compute and data. It was my first PC build. I drew the cooling loop on paper from the case measurements and bent the PEG hard tubes over candles, during senior year finals. I set up the networking by hand on Arch Linux and Nginx. The $4K build paid for itself in cloud savings.",
    tech: ["RTX 3070 (8GB)", "128GB RAM", "Ryzen 5", "Liquid cooling", "CUDA", "Arch Linux", "Nginx"],
    image: {
      src: "/projects/gpu-server.webp",
      alt: "The finished server in its white case, with purple light glowing on the wall behind it",
      width: 1200,
      height: 900,
    },
  },
  {
    title: "DonateIt",
    category: "early",
    year: 2020,
    description:
      "A charitable donation platform that contextualizes contributions using cost-of-living data across countries, helping donors understand the real-world impact of their money.",
    tech: ["HTML5", "CSS", "JavaScript", "jQuery", "SCSS"],
    link: "https://devpost.com/software/donateit-4il5tg",
  },
  {
    title: "Project Iris",
    category: "early",
    year: 2020,
    description:
      "An application that identifies objects in the real world through your camera and translates their names into your language — bridging the physical and linguistic gap for language learners.",
    tech: ["Python", "Computer Vision", "Object Detection", "Translation"],
    link: "https://github.com/infinityp913/Project-Iris",
  },
  {
    title: "Readable",
    category: "early",
    year: 2020,
    description:
      "A web app that uses your camera to capture hard-to-read text and reads it back to you aloud. Designed to be simple — ideal for the elderly, visually impaired, and those with reading difficulties.",
    tech: ["JavaScript", "OCR", "Text-to-Speech", "Camera API"],
    link: "https://github.com/infinityp913/Readable",
    image: {
      src: "/projects/readable.jpg",
      alt: "Readable capturing a page of book text with a phone camera to read it aloud",
      width: 1200,
      height: 675,
    },
  },
  {
    title: "TampAlert!",
    category: "early",
    year: 2019,
    description:
      "A mobile app connecting users facing period emergencies with nearby community members willing to supply sanitary products — peer-to-peer, like a ride-share for menstrual supplies.",
    tech: ["Android Studio", "Firebase", "Google Maps API", "Java"],
    link: "https://devpost.com/software/tampalert",
  },
  {
    title: "Trashcan Finder",
    category: "early",
    year: 2019,
    description:
      "Helps users locate nearby trashcans via real-time mapping, and enables organizations to identify areas lacking waste disposal infrastructure.",
    tech: ["Android Studio", "Firebase", "Google Maps API", "Java", "GCP"],
    link: "https://devpost.com/software/trashcan-finder",
  },
  {
    title: "Induino Ultrasonic Distance Measurer",
    category: "early",
    year: 2012,
    description:
      "Built on Induino — a low-cost, Indian alternative to Arduino. An ultrasonic sensor fires sound waves and measures the distance to the nearest object by timing how long the echo takes to return, using the speed of sound to convert time into distance.",
    tech: ["Induino", "C++", "Ultrasonic Sensor", "Embedded Systems"],
  },
  {
    title: "VR Headset for Education",
    category: "hardware",
    year: 2019,
    description:
      "A prototype headset built with my twin brother from $300 of parts, when a HoloLens cost $3,500. I trained hand-tracking neural networks and ran them on the device, so you control it with your hands and no controllers. I wrote CUDA and cuDNN code for the Jetson's GPU to cut the delay between input and display, and built a whiteboard app for drawing with a finger, with lessons inside it.",
    tech: ["Jetson Nano", "Google Cardboard", "Unreal Engine", "TFLite", "TensorRT", "CUDA", "cuDNN", "C++"],
  },
];

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function linkLabel(href) {
  if (!href) return "Open ↗︎";
  if (href.includes("github.com")) return "GitHub ↗︎";
  if (href.includes("devpost.com")) return "Devpost ↗︎";
  if (href.startsWith("https://x.com/")) return "Post on X ↗︎";
  return "Open ↗︎";
}

function Tech({ items }) {
  if (!items.length) return null;
  return (
    <p className="mt-3 text-[15px] text-muted">{items.join(", ")}</p>
  );
}

const groups = Object.entries(categories).map(([id, name]) => ({
  id,
  name,
  projects: projects
    .filter((p) => p.category === id)
    .sort((a, b) => b.year - a.year),
}));

export default function ProjectsPage() {
  const cardRefs = useRef([]);
  const [expanded, setExpanded] = useState({});

  function togglePipeline(title) {
    setExpanded((prev) => ({ ...prev, [title]: !prev[title] }));
  }

  useEffect(() => {
    document.body.classList.add("js-animations");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.1 },
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => {
      document.body.classList.remove("js-animations");
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <Head>
        <title>Projects | Ananth Preetham</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Hackathon projects and side builds by Ananth Preetham."
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <PageShell
        title="Projects"
        aside={
          <>
            <p>
              What I&apos;ve built, by kind. Many were built with friends and
              family, most often with my twin brother,{" "}
              <a
                href="https://www.linkedin.com/in/sid-preetham-245768166/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Sid
              </a>
              .
            </p>
            <ul aria-label="Kinds of work" className="mt-2">
              {groups.map(({ id, name }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="inline-flex min-h-[44px] items-center text-ink underline decoration-faint underline-offset-[3px] hover:decoration-ink"
                  >
                    {name}
                  </a>
                </li>
              ))}
            </ul>
            <Quote color="meadow" by="Note to myself">
              The secret is grit.
            </Quote>
          </>
        }
      >
        {groups.map(({ id, name, projects: groupProjects }) => (
          <section key={id} id={id} className={styles.group}>
            <h2 className={styles.heading}>{name}</h2>
            {groupProjects.map((project) => {
              const picture = project.art || project.image;
              return (
                <div
                  key={project.title}
                  id={slugify(project.title)}
                  ref={(el) => {
                    cardRefs.current[projects.indexOf(project)] = el;
                  }}
                  className={`project-card ${styles.tile} ${picture ? styles.picture : styles.split}`}
                >
                  {picture && (
                    <div
                      className={`${styles.art} ${project.art ? styles.mint : ""}`}
                    >
                      {project.art || (
                        <Image
                          src={project.image.src}
                          alt={project.image.alt}
                          width={project.image.width}
                          height={project.image.height}
                          sizes="(max-width: 900px) 100vw, 35vw"
                          className={styles.whole}
                        />
                      )}
                    </div>
                  )}
                  <div>
                    <h3 className={styles.heading}>
                      <span>{project.title}</span>
                    </h3>
                    <p className="text-[15px] text-muted">
                      {project.when ?? project.year}
                    </p>
                    {project.link && (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center text-ink underline decoration-faint underline-offset-[3px] hover:decoration-ink"
                      >
                        {linkLabel(project.link)}
                      </a>
                    )}
                    {!picture && <Tech items={project.tech} />}
                  </div>
                  <div>
                    <p className="leading-relaxed">{project.description}</p>
                    {picture && <Tech items={project.tech} />}
                    {project.pipeline &&
                      (() => {
                        const imageId = `project-pipeline-${slugify(project.title)}`;
                        const isOpen = !!expanded[project.title];
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => togglePipeline(project.title)}
                              aria-expanded={isOpen}
                              aria-controls={imageId}
                              className="mt-2 -mb-2 inline-flex items-center gap-1.5 min-h-[44px] text-[15px] text-muted hover:text-ink transition-colors"
                            >
                              <Chevron open={isOpen} className="h-3 w-3" />
                              {isOpen ? "Hide pipeline" : "Show pipeline"}
                            </button>
                            {isOpen && (
                              <div
                                id={imageId}
                                className="mt-3 rounded-md bg-sunken p-3 project-image-reveal"
                              >
                                <p className="text-[15px] text-muted mb-3">
                                  {project.pipeline.caption}
                                </p>
                                <div className="flex items-start gap-3 overflow-x-auto pb-1">
                                  {project.pipeline.steps.map((step, i) => (
                                    <div
                                      key={step.label}
                                      className="flex items-start flex-shrink-0"
                                    >
                                      {i > 0 && (
                                        <span
                                          aria-hidden="true"
                                          className="mt-12 sm:mt-14 mr-3 flex-shrink-0 text-faint"
                                        >
                                          →
                                        </span>
                                      )}
                                      <div className="w-32 sm:w-36 flex-shrink-0">
                                        <Image
                                          src={step.image.src}
                                          alt={step.image.alt}
                                          width={step.image.width}
                                          height={step.image.height}
                                          sizes="144px"
                                          className="h-24 sm:h-28 w-full object-cover rounded border border-line"
                                        />
                                        <p className="mt-2 text-sm text-ink">
                                          {step.label}
                                        </p>
                                        <p className="mt-1 text-sm text-muted leading-relaxed">
                                          {step.caption}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </PageShell>
    </>
  );
}
