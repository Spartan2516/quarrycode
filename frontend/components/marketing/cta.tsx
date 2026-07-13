"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api-client";
import { GithubIcon } from "./icons";

export function Cta() {
  return (
    <section className="border-t border-border/60 py-24 md:py-32">
      <div className="mx-auto max-w-4xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-2xl border border-border bg-card px-8 py-16 text-center"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[100px]"
            style={{ background: "#4fd1c5" }}
          />
          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Connect a repo. Ask your first question in minutes.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-balance text-muted-foreground">
              No config, no setup docs to read first. Sign in with GitHub and
              QuarryCode starts indexing immediately.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="group h-11 px-6 text-sm" asChild>
                <a href={api.githubLoginUrl()}>
                  <GithubIcon className="size-4" />
                  Connect with GitHub
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
