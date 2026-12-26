---
slug: neverball-vr-mini-golf-origins
lang: en
title: "Neverball Began as a VR Mini-Golf Experiment"
description: "Before Neverball asked players to tilt a world, its creator imagined swinging a real putter inside a virtual golf course. The prototype took a stranger turn."
excerpt: "Neverball began with a mini-golf simulation, a tracked putter and an idea for a VR dome. A lost hard drive and a borrowed copy helped send it rolling toward a very different game."
date: 2026-12-26
author: "Mahan Tavakoli"
authorUrl: https://github.com/MahanKenway
category: "Features"
tags:
  - "neverball"
  - "game-history"
  - "game-design"
games:
  - neverball
featured: false
draft: false
keyTakeaway: "Neverball grew out of Robert Kooima’s mini-golf physics prototype and a plan to use a tracked real putter in virtual reality. Super Monkey Ball helped turn that experiment into a game about tilting the world instead."
sources:
  - label: "Robert Kooima’s first-person history of Neverball"
    url: https://cheesetalks.net/neverballHistory.php
  - label: "Official Neverball website"
    url: https://neverball.org/
  - label: "Neverball contributors and original author"
    url: https://github.com/Neverball/neverball/blob/master/doc/authors.txt
  - label: "Neverball source repository and gameplay overview"
    url: https://github.com/Neverball/neverball
faq:
  - q: "Was Neverball originally planned as a marble-rolling game?"
    a: "No. Robert Kooima first built a small mini-golf prototype. The ball-rolling idea arrived later, after he adapted it into a larger tilt-the-floor experiment."
  - q: "What inspired the shift from mini-golf to Neverball?"
    a: "Kooima says Super Monkey Ball caught his attention in 2002. In 2003 he enlarged the ball and mapped mouse movement to the floor’s tilt."
  - q: "Can I play Neverball in a browser today?"
    a: "Yes. The official Neverball site offers a browser version, and PLAYCHIVE has a playable Neverball entry too."
---

Neverball looks like it was designed around one mischievous question: what if the floor moved, but the ball didn’t? Its answer is wonderfully simple. Tilt the world, roll the ball, collect enough coins to open the exit, and try not to tumble off the edge.

But the game did not begin as a ball-rolling puzzle. Robert Kooima first imagined something closer to digital mini-golf—and, for a while, he hoped it might be played with an actual putter inside a virtual-reality room.

## First came the golf course

In 1999, Kooima was a computer-science graduate student working with OpenGL and 3D visualization. He became fascinated by how Quake III’s level tools represented space: rooms and corridors could be assembled from simple geometric solids, and that structure made it easier to reason about both the scenery and what happened inside it.

In June 2001, he used that approach to make a small mini-golf game. It had a basic putting interface, a believable ball simulation and a few short courses. The project went quiet while Kooima moved on to other work, but the central experiment—how a ball should move through a designed 3D space—was already there. In his [first-person account of Neverball’s development](https://cheesetalks.net/neverballHistory.php), he describes how that early physics-and-level-design prototype set the foundation for everything that followed.

## A real putter, a virtual course

The next idea was bigger than a desktop game. While doing real-time visualization work at NASA Langley, Kooima worked with immersive systems including a CAVE and a projected virtual-reality dome. Their tracking equipment suggested an unusual controller: attach a motion sensor to a real putter and feed its movement into the mini-golf simulation.

There was one problem: the source code for the old prototype had disappeared with a failed hard drive. A college friend had kept a copy, though, and sent it back in April 2003. Kooima revived it, called the project Puttnik, and began improving its ball physics. The putter plan explains where Neverball’s physics came from; it still doesn’t explain why players ended up steering the floor.

## Then the ball got bigger

That turn arrived through **Super Monkey Ball**. Kooima had been playing Sega’s new rolling-ball game and wondered whether his physics code could support something similar. In May 2003, he made the ball much larger and mapped the mouse position to the floor’s angle. The old mini-golf experiment suddenly had a different center of gravity: instead of aiming a putt, you were tipping a whole course beneath a ball.

Even the look of the ball began as a debugging choice. Kooima made it transparent so he could see the geometry it touched, then gave it a black-and-white pattern that helped him judge its rotation and momentum. The working title, **Super Empty Ball**, made light of the fact that he cared more about the ball’s behavior than about decorating it with animated monkeys.

[[game:neverball]]

The official [Neverball project page](https://neverball.org/) still sums up the finished idea neatly: tilt the floor, roll the ball and beat the clock. Its [source repository](https://github.com/Neverball/neverball) adds the practical stakes: collect coins to open the exit, earn extra lives, and start again if time runs out or the ball falls. A few rules turn the physics prototype into a game of nerve and timing.

## A game kept quiet until it was ready

Kooima’s other design decision was about when to show the work. He was wary of the open-source slogan “release early, release often” and wanted the game to feel complete before he announced it. From May to July 2003, he quietly added the title screen, sound effects, level transitions, a ball counter and a game-over screen. Players could start, improve and finish a small but whole experience.

He first showed screenshots in July; in August the project appeared publicly under the name Neverball. Version 1.0 followed in early November 2003. The official [contributors file](https://github.com/Neverball/neverball/blob/master/doc/authors.txt) credits Kooima as its original author, composer and graphics artist—a reminder that the tidy little physics toy came from one creator building the whole thing around the feel of a rolling ball.

That history makes Neverball’s central trick feel even more satisfying. The tilt-the-world control wasn’t a gimmick dreamed up in a pitch meeting; it was the answer a working prototype happened to discover. Sometimes the most memorable game mechanic is hiding in the tool you built for a completely different game.

The official site still lets you [play Neverball in a browser](https://neverball.org/), and you can try the PLAYCHIVE version above. Just remember: when the ball rolls off, it wasn’t the ball that made the mistake. It was your world.
