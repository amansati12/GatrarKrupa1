# Gatrar Krupa Taxi Service on Jekyll

Ruby and Bundler build the pages, and browser JavaScript handles the slider, forms, filters, gallery and motion. The optional live Google Reviews endpoint runs in a Cloudflare Pages Function.

## Build and preview

Open this directory in a terminal. Use Ruby 3.4 with RubyGems and a native compiler toolchain. On Windows, the RubyInstaller Devkit supplies the compiler.

~~~sh
bundle install
bundle exec jekyll build --strict_front_matter
bundle exec jekyll serve --host 127.0.0.1 --port 4000 --baseurl=
~~~

The build writes the static website to `_site/`. GitHub Pages serves the site under `/GatrarKrupa1`. The `--baseurl=` option serves the local preview at `http://127.0.0.1:4000/`. If Bundler on Windows reports an invalid `RUBYOPT` switch from a Ruby installation path containing spaces, use `ruby -rbundler/setup -S jekyll` followed by the same `build` or `serve` arguments.

## Edit the site

- `pages/` contains the page templates and SEO front matter.
- `_layouts/` and `_includes/` contain shared layout, navigation, booking, gallery and blog markup.
- `_data/blog.json` contains the travel guides. Each guide has a corresponding front-matter file under `pages/blog/` for its URL and metadata.
- `_data/` also contains the public gallery, vehicle rates, route and navigation records, and featured testimonials.
- `assets/css/` and `assets/js/` contain the theme and browser interactions. `images/` and `videos/` contain the site imagery and slider video.

## Analytics

Set `analytics_id` (Google Analytics 4) and/or `clarity_id` (Microsoft Clarity project ID) in `_config.yml`. Both load only after a visitor allows analytics in the consent prompt. The Microsoft Clarity ID is the short code in the `clarity.ms/tag/...` snippet from Clarity settings.

## Cloudflare Pages preview

Run these commands from this directory to build and preview the site at the local root. The preview serves `_site/`, the redirects and the Reviews Function.

~~~sh
bundle exec jekyll build --strict_front_matter --baseurl=
npm ci
npx --yes wrangler@4.173.0 pages dev _site --port 4177 --ip 127.0.0.1
~~~

The optional Google feed reads `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` from the Function environment. Set those in the Pages project or a local `.dev.vars` file. Set `live_google_reviews: true` for a Cloudflare build with the Function configured. The GitHub Pages build uses the supplied review excerpts and Business Profile links.
