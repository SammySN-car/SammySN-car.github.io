# sammysn-car.github.io

Personal portfolio, served by GitHub Pages from `main` at <https://sammysn-car.github.io/>.
Plain HTML/CSS/JS: no build step and no dependencies.

## Tests

```sh
node --test "tests/*.test.mjs"
```

Requires Node 22+. The suite covers page structure, the theme and navigation scripts (run against
stubbed browser APIs) and an offline HTML/link check (anchors, local assets, head meta). CI runs
the same command on every push and pull request.
