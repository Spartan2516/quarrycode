"use client";

import { motion } from "framer-motion";
import {
  FileSearch,
  GitPullRequest,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Grounded, cited answers",
    description:
      "Every claim links back to the exact file and line range it came from. No hallucinated APIs.",
  },
  {
    icon: Zap,
    title: "Streaming responses",
    description:
      "Answers stream token-by-token, the moment retrieval finishes — no spinner-then-dump.",
  },
  {
    icon: Layers,
    title: "Language-aware chunking",
    description:
      "Code is split along function and class boundaries with tree-sitter, not arbitrary line windows.",
  },
  {
    icon: GitPullRequest,
    title: "Stays in sync",
    description:
      "Re-index on demand — only changed files are re-chunked and re-embedded, so re-syncs are fast.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    description:
      "Row-level security scopes every repo, chunk, and chat to its owner. Your code trains nothing.",
  },
  {
    icon: FileSearch,
    title: "Built for real questions",
    description:
      "\"Where's payment processing?\" \"Find security issues.\" Ask like you'd ask a teammate.",
  },
];

export function Features() {
  return (
    <section id="features" className="border-t border-border/60 py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Everything you need to actually trust the answer
          </h2>
          <p className="mt-4 text-balance text-muted-foreground">
            QuarryCode is built around one idea: an AI answer about your code is
            only useful if you can verify it in one click.
          </p>
        </div>

        <div className="mt-16 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
              className="group relative bg-card p-6 transition-colors hover:bg-secondary/40"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="size-5" />
              </div>
              <h3 className="mt-4 text-sm font-medium text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
