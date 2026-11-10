# HANDOFF — bazaar / phase 27 «اطلاعات پایه»

## BZR-M30 → BZR-M31 (1405/08/19, written at ~205k context)

**Worktree `.claude/worktrees/bzr-base-data`, branch `bazaar/bzr-m30-base-data`** (cut from `origin/main` after the rial pack, PR #74, was merged). Pushed to `shared`; no PR yet.

- **Done this session:** rial pack closed (card 20 `08d95712`; card 17 rows ۱–۶ PASS; PR #74 opened and since merged). `:4108` now runs as systemd user unit `bazaar-rial-4108` (DB `bazaar_rial_verify`; both logins reset to the DEV_LOGINS password). Phase 27 started from ۰۴'s words: spec `docs/bazaar/features/base-data.md`; research `docs/bazaar/features/research/item-master-dasht-sepidar.md`; architect pass 1 `SURVEY.md` + `QUESTIONS.fa.md` (Q1–Q20); pass 2 `QUESTIONS-2.fa.md` (Q21–Q35) + SURVEY §8 «Pass 2 impact» (5 waves, ~110 files).
- **۰۴ answers:** Q1–Q21 answered, recorded in the table at the end of `features/base-data.md`. Three went against the recommendation: Q1 (leaf-only), Q8 (per-org Unit table), Q12 (full batch/serial/expiry tracking in this phase).
- **Next, in order:**
  1. Ask ۰۴ **Q22–Q35 one at a time** (he asked for this), in the same short format: question, options, recommendation with its reason. Record each answer at once as a row in the `features/base-data.md` table and commit periodically. Questions go as text: `AskUserQuestion` is off on this machine.
  2. When all are answered: `impl-architect` pass 3 writes `PACK.md` + `cards/NN.md` for the 5 waves (SURVEY §8). Cards in English, then dispatch per the protocol.
- **Rules carried over:** every behaviour choice goes to ۰۴ with options; never ship a default unasked. Dispatch prompts: no checkout/restore/stash/reset; commit with a pathspec only; never commit `pnpm-lock.yaml`/`tmp-*`; push branches to `shared` + `fork`, never main; no per-card browser tests; ROADMAP 23/26 excluded; `crm-demo/**` untouched. Turn caps: chore 30, others 110, verify 60. Never restart `:4105/:4106`/`:4108` or write their DBs.
- **Reminders for ۰۴:** browser review of phases 17/21 (#71/#72) is pending; card 13's DROP still waits on PMO's TOMAN counts; the verifier saw «102345» once when typing keystroke by keystroke into a money field that held «0» (not reproduced with fill). Worth trying by hand.
