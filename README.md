# Activhome Media Player Sonos

A standalone Sonos media player card for Home Assistant, with favorites browsing, search, grouping, volume, shuffle and repeat controls.

## Features

- Native Sonos media player controls
- Play / pause, previous and next
- Volume and mute controls
- Shuffle and repeat controls
- Sonos speaker grouping
- Sonos Favorites browser
- Search inside Sonos Favorites
- Global search across Sonos Favorites
- Direct playback of playable albums, playlists, radio stations and tracks
- Artwork display
- No Music Assistant dependency
- No Activhome Music backend dependency

## Installation

### HACS

Add this repository as a custom Lovelace repository in HACS, then install **Activhome Media Player Sonos**.

### Manual installation

Copy:

`activhome-media-player-sonos.js`

to your Home Assistant `www` directory and add it as a JavaScript module resource.

## Configuration

Minimal example:

```yaml
type: custom:activhome-media-player-sonos
entity: media_player.salon
```

The card uses standard Home Assistant `media_player` services and the native Sonos media browser.

## Requirements

- Home Assistant
- Sonos integration
- At least one Sonos `media_player` entity

## Compatibilité

Développé pour Home Assistant et les tableaux de bord Lovelace.

## Auteur

**Iouri Becq / Activhome**

## Contact

- Contact direct : i.becq@activ-home.ch
- Contact projet : info@activ-home.ch

## Licence

MIT License © 2025–2026 — Iouri Becq / Activhome
