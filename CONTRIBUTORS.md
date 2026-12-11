# Contributing to Digital Andon

Digital Andon does one thing: it makes andons visible and unambiguous across the company across any team working digitally.

It is deliberately minimal, and staying minimal is a feature which makes it useful to any team.

## Before you write code

1. Talk to a maintainer to request a feature, either by opening an issue to describe the problem you're trying to solve or as a message on Slack.
2. PRs for features that weren't discussed won't be accepted without a feature request.
3. Bug fixes and typo fixes can go straight to a PR.

## What we say yes to

- Changes that make andons more visible or easier to raise for everyone.
- Fixes, performance, accessibility, clearer wording.

## What we say no to

- Features that serve one team's workflow or one tool.
- Excessive settings and options. Every toggle is a decision pushed onto every user.
- Anything that changes the experience for people who don't use it.
- Rules the tool enforces on people (limits, expiry, required fields) – Digital Andon should not impose too many constraints on how it is used.

## "But my team needs X"

By default, use the API to solve your problem.

Personal tokens let you raise and clear work items from any script or workflow (see the GitHub sync template). If your idea can be built as an automation, it should be. That keeps the app small and lets your team change it without waiting for us.

## Pull requests

- Ideally, one change per PR, linked to its issue so that good changes aren't batched with contested ones.
- Keep it small. If it needs a long explanation, it's probably two PRs.
- Keep the docs up-to-date.
