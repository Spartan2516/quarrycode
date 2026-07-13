"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileCode2, Sparkles } from "lucide-react";

const QUESTION = "How does authentication work in this repo?";

type AnswerPart =
  | { type: "text"; value: string }
  | { type: "citation"; value: string }
  | { type: "code"; value: string };

const text = (value: string): AnswerPart => ({ type: "text", value });
const citation = (value: string): AnswerPart => ({ type: "citation", value });
const code = (value: string): AnswerPart => ({ type: "code", value });

const ANSWER_PARTS: AnswerPart[] = [
  text("Authentication is handled by "),
  citation("middleware/auth.ts:14-52"),
  text(". Incoming requests are checked for a signed JWT in the "),
  code("Authorization"),
  text(" header, which is verified against the secret in "),
  citation("lib/session.ts:8-21"),
  text(". If the token is missing or expired, the request is redirected to "),
  citation("app/login/route.ts:1-18"),
  text(" to restart the GitHub OAuth flow."),
];

type Phase = "typing-question" | "thinking" | "streaming" | "done" | "resetting";

export function AiDemo() {
  const [phase, setPhase] = useState<Phase>("typing-question");
  const [questionChars, setQuestionChars] = useState(0);
  const [answerTokens, setAnswerTokens] = useState(0);

  const totalTokens = ANSWER_PARTS.length;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    if (phase === "typing-question") {
      if (questionChars < QUESTION.length) {
        timer = setTimeout(() => setQuestionChars((c) => c + 1), 28);
      } else {
        timer = setTimeout(() => setPhase("thinking"), 500);
      }
    } else if (phase === "thinking") {
      timer = setTimeout(() => setPhase("streaming"), 900);
    } else if (phase === "streaming") {
      if (answerTokens < totalTokens) {
        timer = setTimeout(() => setAnswerTokens((t) => t + 1), 180);
      } else {
        timer = setTimeout(() => setPhase("done"), 2400);
      }
    } else if (phase === "done") {
      timer = setTimeout(() => setPhase("resetting"), 400);
    } else if (phase === "resetting") {
      timer = setTimeout(() => {
        setQuestionChars(0);
        setAnswerTokens(0);
        setPhase("typing-question");
      }, 400);
    }

    return () => clearTimeout(timer);
  }, [phase, questionChars, answerTokens, totalTokens]);

  return (
    <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card text-left shadow-2xl shadow-black/40">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-3 font-mono text-xs text-muted-foreground">
          quarrycode — acme/payments-api
        </span>
      </div>

      <div className="min-h-[220px] px-5 py-5">
        <div className="flex items-start gap-3">
          <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-medium text-foreground">
            Y
          </div>
          <p className="pt-0.5 text-sm text-foreground">
            {QUESTION.slice(0, questionChars)}
            {phase === "typing-question" && (
              <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-primary" />
            )}
          </p>
        </div>

        {phase !== "typing-question" && (
          <div className="mt-5 flex items-start gap-3">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Sparkles className="size-3.5" />
            </div>

            <div className="flex-1 text-sm leading-relaxed text-foreground">
              {phase === "thinking" ? (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </span>
              ) : (
                <span>
                  {ANSWER_PARTS.slice(0, answerTokens).map((part, i) =>
                    part.type === "text" ? (
                      <span key={i}>{part.value}</span>
                    ) : part.type === "citation" ? (
                      <CitationChip key={i} label={part.value} />
                    ) : (
                      <code
                        key={i}
                        className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[13px] text-foreground"
                      >
                        {part.value}
                      </code>
                    )
                  )}
                  {phase === "streaming" && (
                    <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-primary" />
                  )}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CitationChip({ label }: { label: string }) {
  return (
    <AnimatePresence>
      <motion.span
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="mx-1 inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 align-middle font-mono text-[12px] text-primary"
      >
        <FileCode2 className="size-3" />
        {label}
      </motion.span>
    </AnimatePresence>
  );
}
