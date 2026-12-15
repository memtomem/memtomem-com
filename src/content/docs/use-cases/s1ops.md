---
title: Compare routing errors and review volume with s1ops
description: Test two System 1 confidence thresholds on 1,200 synthetic tickets against a daily review budget.
---

Suppose your support team can review 500 tickets a day. Which System 1 predictions can you afford to route automatically?

1. Open the [English Community demo](https://memtomem.github.io/s1ops/?lang=en). It uses 1,200 synthetic tickets and requires no installation or customer data.
2. At **80%**, count the tickets routed automatically and the mistakes among them.
3. Switch to **95%** and compare how many tickets need review.

| Confidence threshold | Auto-routed | Errors among auto-routed tickets | Sent for review |
| --- | ---: | ---: | ---: |
| 80% | 731 | 71 | 469 |
| 95% | 180 | 4 | 1,020 |

Raising the threshold prevents 67 automatic routing errors but adds 551 reviews. With a limit of 500, **520 tickets would carry over**. At 80% you have room for 31 more reviews, but you still need to decide whether 71 errors are acceptable.

Repeat the comparison with your own labeled examples before deploying. When the SDK's `DecisionGate` returns `ESCALATE`, your application sends the ticket to a System 2 model or a human reviewer.

[Get started with the SDK and Workbench](/s1ops/#start)

[Start the Python SDK tutorial](/developers/s1ops/)
