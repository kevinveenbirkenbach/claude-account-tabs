# Account Tabs for Claude

A small Firefox extension for people with more than one Claude account. Every
account stays signed in in tabs of its own colour, and one click opens the
page you are looking at in another account.

## What it does

- **Switch**: click the toolbar button on any page of claude.ai and pick an
  account. The same page opens next to it, signed in as that account. This
  also answers "This session couldn't be found": open the link as the other
  account.
- **Switch by keyboard**: `Alt+Shift+A` opens the page in the next account.
- **Guided sign-in**: enter the email address once. The extension copies it,
  opens the sign-in page and, if you like, your webmail in the same colour,
  so the link in Claude's email signs in the right account. Entering the same
  address again changes its webmail.

The interface speaks English and German.

## How it works

The extension uses the container tabs built into Firefox. Each account is one
container with its own cookies, so the accounts never sign each other out.

It has no standing access to any website and never reads your cookies or
passwords. After your click it reads the address of the current tab, nothing
else. The email and webmail addresses you enter are stored on your computer
only. Nothing is sent anywhere.

| Permission | Why |
| --- | --- |
| `contextualIdentities` | create and list the containers |
| `cookies` | Firefox asks for it to open a tab in a container |
| `activeTab` | know which page to open in the other account |
| `storage` | remember the email and webmail address of each account |

## Install

Firefox 153 or newer is needed.

**Try it**: open `about:debugging#/runtime/this-firefox`, choose
**Load Temporary Add-on** and pick `extension/manifest.json`. It stays until
Firefox closes.

**Keep it**: Firefox only keeps extensions that Mozilla has signed.

1. Run `npm ci` and `npm run build`; the file lands in `dist/`.
2. Upload it at <https://addons.mozilla.org/developers/addon/submit/> and
   choose **On your own**, so it is signed but not listed.
3. Download the signed file and open it in Firefox.

## Develop

| Command | Purpose |
| --- | --- |
| `npm ci` | install the tools |
| `npm test` | fast tests |
| `npm run test:firefox` | in a real Firefox, needs `geckodriver` |
| `npm run lint` | Mozilla's own checks |

## Licence

[MIT](LICENSE), Kevin Veen-Birkenbach. This is an independent project, not
made or endorsed by Anthropic. Claude is a trademark of Anthropic.
