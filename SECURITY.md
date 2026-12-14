# Security policy

Lanes handles accounts, passkeys, two-factor authentication, API tokens and
file uploads, so security reports are taken seriously.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Email **report@alexandev.com** with:

- what the problem is and what an attacker could do with it,
- the steps to reproduce it (a proof of concept helps),
- the version or commit you tested against.

You will get a reply within a few days. Once the issue is confirmed, a fix is
prepared and released, and you are credited in the release notes unless you
would rather stay anonymous. Please give a reasonable amount of time for a fix
before disclosing the issue publicly.

## Supported versions

Only the latest release on the `main` branch receives security fixes. If you
self-host Lanes, keep your installation up to date.

## Scope

In scope: the Lanes application code in this repository, including the web
app, the REST API, the MCP endpoint and the Docker setup.

Out of scope: vulnerabilities in third-party dependencies that are already
public (report those upstream), and issues that require an already
compromised server or administrator account.
