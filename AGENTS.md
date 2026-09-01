# Agent instructions

## Autonoma test data

Autonoma is the end-to-end testing system that provisions realistic data before browser scenarios and removes it afterward. Its factories run through this app's own creation paths via the `/api/autonoma` endpoint, so tests exercise the same validation and side effects as production.

Whenever models or the code that creates them change, add or update the matching Autonoma factory and recipe data, then revalidate the endpoint lifecycle.
