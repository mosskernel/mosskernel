---
name: Track Arcade
order: 5
tags: [TypeScript, NestJS, React]
repo: https://github.com/mosskernel/track-arcade
card: "A party game for your Spotify playlists. Did this song come out before or after the year on the TV?"
---
A music party game for your Spotify playlists. The TV plays a song, and everyone guesses on their phone whether it came out before or after the year on screen. Players join by scanning a QR code, with no app or Spotify account needed on their phone.

Under the hood it's an Nx monorepo: a NestJS server running the game rules over Socket.IO, and a React app that serves as both the host screen and the phone controller. The server keeps the release years secret until everyone has guessed. Phones that lock or reload rejoin with their score intact, because at a party that happens constantly.
