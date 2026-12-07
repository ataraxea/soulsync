# Spotify OAuth Connection

## Connection flow

1. An authenticated SoulSync user starts Spotify OAuth.
2. The API creates a one-time state with a 10-minute TTL.
3. Spotify redirects to the configured backend callback.
4. The backend validates and consumes the OAuth state.
5. Spotify tokens are exchanged and encrypted.
6. A one-time confirmation ticket is stored in Redis.
7. The browser receives a 303 redirect to the frontend.
8. The ticket is delivered through the URL fragment.
9. The frontend restores its SoulSync session.
10. The frontend removes the fragment and confirms the ticket.
11. The backend persists the encrypted Spotify connection.
12. The user returns to the Music page.

## Local development

Frontend:
http://localhost:3000

Spotify redirect URI:
http://127.0.0.1:4000/api/v1/integrations/spotify/callback

The configured frontend origin must match the browser origin.

## Security

- OAuth state is single-use.
- Confirmation tickets expire after five minutes.
- Tickets are bound to the initiating SoulSync user.
- Spotify tokens are not exposed to the frontend.
- Callback responses disable caching and referrer sharing.
- Provider errors are not included in redirect URLs.

## Limitations

An expired SoulSync session requires login and a new connection.
Pending OAuth attempts expire automatically.
Concurrent browser sessions and OAuth replay behavior require
additional end-to-end testing before production deployment.