---
title: Balance
summary: Split bills with a link. No accounts, no ads, works offline.
cover: /projects/balance/cover.png
coverAlt: Balance on a phone, showing a group's balances and the fewest transfers to settle up.
coverWidth: 780
coverHeight: 1688
tags: [typescript, react, pwa, self-hosted]
repo: https://github.com/Altirix/balance
draft: true
featured: true
order: 1
---

<!-- The cover is pulled from the Balance repository by pnpm sync:covers (config/project-covers.json). -->

Balance is a web app for sharing costs with friends, family and flatmates. You make a group, share
one link, and everyone adds what they paid. Balance shows who owes whom, with the fewest payments.
It installs on a phone like an app and keeps working with no signal.

## Why it exists

|                         |                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------- |
| **No accounts**         | The group link is the key. Open it, pick your name, and you are in.             |
| **Works offline**       | Expenses are saved on the phone and sync when the signal returns.               |
| **No ads, no trackers** | No third-party scripts and no analytics. A build check fails if one slips in.   |
| **Exact money maths**   | Every amount is a whole number of cents, and shares always add up to the total. |

## How it is built

A TypeScript monorepo: a React PWA with IndexedDB for offline storage, a Hono API on Postgres,
and a worker for background jobs. It is free software (AGPL-3.0) and runs on your own server with
Docker Compose or NixOS.
