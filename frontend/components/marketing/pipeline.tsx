"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import {
  Braces,
  Database,
  FolderGit2,
  MessageSquareText,
  ScanSearch,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  { icon: FolderGit2, label: "Clone repo" },
  { icon: ScanSearch, label: "Scan files" },
  { icon: Braces, label: "Chunk code" },
  { icon: Sparkles, label: "Embed" },
  { icon: Database, label: "Vector index" },
  { icon: MessageSquareText, label: "Ask anything" },
] as const;

export function Pipeline() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="pipeline" className="border-t border-border/60 py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            From repository to answer, automatically
          </h2>
          <p className="mt-4 text-balance text-muted-foreground">
            Every connected repo goes through the same pipeline — no manual
            indexing, no config files to write.
          </p>
        </div>

        <div ref={ref} className="mt-16">
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div
              aria-hidden
              className="absolute top-1/2 left-0 right-0 hidden h-px -translate-y-1/2 bg-border md:block"
            />
            {STAGES.map((stage, i) => (
              <motion.div
                key={stage.label}
                initial={{ opacity: 0, y: 16 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative z-10 flex flex-1 flex-col items-center gap-3 text-center"
              >
                <div
                  className={cn(
                    "flex size-14 items-center justify-center rounded-full border bg-card",
                    i === STAGES.length - 1
                      ? "border-primary/50 text-primary"
                      : "border-border text-foreground"
                  )}
                >
                  <stage.icon className="size-5" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {stage.label}
                </span>

                {i < STAGES.length - 1 && (
                  <PipelineDot delay={i * 0.4} active={inView} />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function PipelineDot({ delay, active }: { delay: number; active: boolean }) {
  return (
    <motion.span
      aria-hidden
      className="absolute top-7 hidden size-1.5 rounded-full bg-primary md:block"
      style={{ left: "50%" }}
      animate={
        active
          ? { left: ["50%", "150%"], opacity: [0, 1, 1, 0] }
          : { opacity: 0 }
      }
      transition={{
        duration: 1.6,
        delay: 1 + delay,
        repeat: Infinity,
        repeatDelay: STAGES_REPEAT_DELAY,
        ease: "linear",
      }}
    />
  );
}

const STAGES_REPEAT_DELAY = (STAGES.length - 1) * 0.4 + 1.5;
