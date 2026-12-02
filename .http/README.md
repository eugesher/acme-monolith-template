# HTTP requests

Posting collections for checking the apps by hand, one per app: `staff-app`, `customer-app` and `processor-app`.

## Install Posting

You need Posting 2, not Posting 3. The requests get their tokens from Python scripts, and Posting 3 doesn't run scripts. Posting 3 is installed with Homebrew, a release download or `go install`, and it's also called `posting`. If you have both, the one that comes first in `PATH` starts. Then run Posting 2 as `~/.local/bin/posting`.

Moving the collections to Posting 3 is in the plans.

Posting 2 is installed with uv. If you don't have uv yet, install it and open a new terminal:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Then install Posting 2:

```bash
uv tool install --python 3.13 'posting<3'
```

uv downloads Python 3.13 by itself, so you don't need Python on the machine.

## Run

The requests need the seed and the running apps. Then open a collection from the repository root:

```bash
posting --collection .http/staff-app --env .http/dev.env
```

For the other apps, put `customer-app` or `processor-app` instead of `staff-app`. `Ctrl+C` quits.

How to load the seed and start the apps, how a collection is laid out and where the tokens come from is in the main README, in [The `.http/` collections](../README.md#the-http-collections).
