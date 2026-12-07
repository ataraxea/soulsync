# Global Music Player

## Architecture

MusicPlayerProvider stores the selected Spotify item
and the expanded/collapsed state.

MusicPlayerShell is mounted inside the authenticated
application layout.

GlobalMusicPlayer renders a single Spotify Embed.

The Music page selects tracks and albums through
the shared MusicPlayerContext.

## Features

- Persistent player during client-side navigation.
- Track and album embeds.
- Expanded and collapsed presentation.
- Responsive desktop and mobile positioning.
- Explicit close action.
- Cleanup on logout or Spotify disconnect.

## Limitations

- Full page reloads reset the player.
- Spotify controls playback inside the embedded iframe.
- Selecting an item does not guarantee autoplay.
- Full playback depends on Spotify and browser availability.
- Local playlist catalog items do not have Spotify IDs.
- No custom streaming, downloading or audio processing.
- No playback synchronization between users.

The player does not expose Spotify access or refresh tokens.