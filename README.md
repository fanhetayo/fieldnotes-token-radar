# Fieldnotes / token research radar

[![make.fun token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/fanhetayo/fieldnotes-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![reward](https://make.fun/badge/token-radar-01/fanhetayo/fieldnotes-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

An original, offline research prototype prepared for the make.fun token launch radar bounty. The badges target the planned fanhetayo/fieldnotes-token-radar repository; they are not evidence of submission or a reward. NOT submission-ready: repository publication and transcript eligibility remain unresolved. Local execution needs no wallet, spending, signing, publication, transcript upload or dependencies.

Official offline pre-submit checks passed the competition window, intake size, MIT license, root entrypoint and dossier size on 2026-12-07. The overall check failed transcripts_present because no transcript was supplied. This is not a grading result or acceptance; repository ownership, creation date and pushed commit are checked at submission.

## Run (PowerShell, from candidate)

```powershell
& 'C:\Program Files\nodejs\node.exe' --test .\tests\model.test.ts
& 'C:\Program Files\nodejs\node.exe' .\main.ts --input ..\official-kit\token-radar-01-kit\input\snapshot.json --output .\output
```

Validated using Node v24.14.0 native TypeScript. Bare node on this machine is not the runtime. Default input/output paths follow the bounty container contract; locally always pass the paths above. Open `output\dashboard\index.html` directly in a browser. Outputs are deterministic for identical snapshot and screenshot bytes: board.json, data.js, three dashboard files, screenshots, dossier.json and prototype-status.json. Missing screenshots deliberately leave the dossier incomplete rather than inventing evidence.

## Original model

Market-cap/TVL comparables are token-bearing snapshot records, excluding recognizable wrappers, bridge products, exchanges and version suffixes. Shared token IDs (or ticker fallback) are deduplicated; lexically last slug wins deterministically, not because it is economically superior. This conservative mechanical choice and ticker collisions remain limitations.

At least five same-category peers are required. Otherwise the global peer set is used; fewer than five global peers triggers explicit policy ratios 0.10, 0.25, 0.40. Ratios are winsorized at P10/P90, then median-calibrated. Central scenario = TVL x median ratio x (0.5 + confidence / 200) x bounded growth factor. Growth factor = 1 + clamp(7d percent,-30,30)/300, or 1 when missing. Confidence is data completeness: 55/30/10 points for category/global/policy mode, up to 15 for peer count, 10 each for growth and valid tracking age, 5 for chain coverage, capped at 95. It is not a safety or launch probability. Low/high scenarios use half P25 and 1.5 P75; no statistical coverage is claimed. Ranks descend by central scenario, with slug tie-breaks.

All authoritative watchlist entries are retained even when stricter extension filters would reject their category. Outside the watchlist, wrappers, staked products, bridges, exchange-branded products, existing tokens and versioned names are excluded. ParentProtocol is absent from the snapshot: off-watchlist parent products cannot be conclusively identified and are explicitly flagged for manual review. Some extensions exceed the watchlist TVL floor; 'beyond the floor' means outside the authoritative list, not necessarily smaller.

## Verification and evidence

Sealed input dated 2026-11-14: 758 protocols; output 194 candidates, all 40 watchlist entries, 154 extensions, 564 records set aside. Seven node:test cases cover exclusions, actual gate row shape and full coverage, deterministic reordered inputs, sparse comparables, nulls, duplicate-token peers and safe script serialization. Browser checks exercise detail, Lending filter (16 matches), empty state, reset (194), and a 390px mobile viewport without document overflow.

Three original browser captures in screenshots show the board, detail and filtered view. Captured locally from this dashboard, not copied from starter assets. The browser produced high-DPI images despite requesting CSS scale; those original captures were downsampled to 1440 x 900 using System.Drawing, without altering their content. Dossier uses the unmodified mandated library. Dimensions, bytes and vendor reconstruction are checked locally; official scoring and independent visual review remain pending. The official pre-submit command expects out/dossier.json for its size check: run main.ts with --output .\out before checking. Offline checking uses MAKEFUN_OFFLINE=1 and the kit CLI's check --kit <kit-directory> --repo <candidate-directory> --worktree --json; do not supply or upload transcripts until their eligibility and disclosure have been reviewed. Capture again after UI/data changes; output generation does not automatically recapture browser images.

## Limits and safety

No observed eligibility, token launch, token supply, unlocks, revenue, audit results or ownership metadata exists in the snapshot. Market cap is not FDV or a reward. TVL can be recursive and comparables economically dissimilar. No profit is guaranteed. Category-specific plans are no-spend research checklists: paper modeling, identity/terms/security review and stop unless incentives are independently verified. Unknown facts remain unknown.

## Attribution

Original Fieldnotes model, UI, tests and runner are MIT licensed. Input schema, gate contract and vendor integration are informed by the official token-radar-01 starter, Copyright (c) 2026 the make.fun team. `vendor\makefun-board.ts` is copied byte-for-byte from that kit; `vendor\LICENSE` preserves its original MIT license. No starter screenshots or dashboard code are reused. Snapshot remains read-only in the sibling official kit.
