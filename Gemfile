source "https://rubygems.org"

# Only needed for previewing on your own computer (bundle exec jekyll serve).
# GitHub Pages builds the live site with its own copy of these.
gem "github-pages", group: :jekyll_plugins

# Needed by Jekyll's preview server on Ruby 3 and later
gem "webrick", "~> 1.8"

# Windows and JRuby helpers
platforms :mingw, :x64_mingw, :mswin, :jruby do
  gem "tzinfo", ">= 1", "< 3"
  gem "tzinfo-data"
end
gem "wdm", "~> 0.1", platforms: [:mingw, :x64_mingw, :mswin]
