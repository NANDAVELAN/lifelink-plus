# Contributing to LifeLink+

Thanks for helping. First-time contributors are welcome.

## Pick something to work on

1. Look at the [open issues](https://github.com/NANDAVELAN/lifelink-plus/issues). The ones labelled **good first issue** are small and don't need you to know the whole project.
2. Comment on the issue before you start, so two people don't do the same work.
3. For an idea or bug that has no issue yet, open one first and describe it.

## Set up

You need Node.js 20 or later.

```bash
# Fork the repo on GitHub, then:
git clone https://github.com/YOUR-USERNAME/lifelink-plus.git
cd lifelink-plus
npm ci
npm run lint
npm test
```

The type check, tests and build work without any keys. To run the app itself you need your own free Firebase project and an OpenRouter API key: follow [Run it locally](README.md#run-it-locally).

## Make your change

1. Create a branch: `git checkout -b short-description`.
2. Keep the pull request to one issue. Small ones are reviewed faster.
3. Put logic that doesn't need Firebase or React in `src/lib/logic.ts`, and add a test for it in `src/lib/logic.test.ts`.
4. If you change who can read or write data, change `firestore.rules` too. The rules are the security boundary, not the UI.
5. Run these before you push:

   ```bash
   npm run lint
   npm test
   npm run build
   ```

## Open the pull request

Say what changed, why, and how you checked it. Link the issue with `Fixes #number`. Add a screenshot if the change is visible.

## Keep secrets out

Never commit `.env` or an API key. If you find a security problem, don't put the details in a public issue. Message the maintainer through their [GitHub profile](https://github.com/NANDAVELAN) first.
