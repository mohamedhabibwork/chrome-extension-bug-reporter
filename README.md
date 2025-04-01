# Chrome Extension Bug Reporter

A Chrome extension that helps users report broken buttons on webpages. Built with modern web technologies and a focus on user experience.

## Features

- 🔍 Easy bug reporting with one click
- 📝 Detailed button information collection
- 🎨 Visual highlighting of selected elements
- 📊 Comprehensive reports view
- 🔎 Advanced search functionality
- 📅 Date range filtering
- 🌙 Dark mode support
- ⌨️ Keyboard shortcuts

## Project Structure

```
chrome-extension-bug-reporter/
├── src/                    # Source code
│   ├── popup.js           # Extension popup logic
│   ├── content.js         # Content script for page interaction
│   ├── background.js      # Background service worker
│   ├── reports.js         # Reports page logic
│   └── supabase.js        # Supabase client configuration
├── public/                 # Static files
│   ├── popup.html         # Extension popup UI
│   ├── reports.html       # Reports page UI
│   ├── popup.css          # Popup styles
│   └── content.css        # Content script styles
├── icons/                  # Extension icons
├── supabase/              # Database migrations
│   └── migrations/        # SQL migration files
├── dist/                  # Build output
├── manifest.json          # Extension manifest
├── webpack.config.js      # Webpack configuration
├── package.json           # Project dependencies
├── .env                   # Environment variables
├── LICENSE               # MIT License
└── PRIVACY_POLICY.md     # Privacy policy
```

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/chrome-extension-bug-reporter.git
   cd chrome-extension-bug-reporter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file with your Supabase credentials:
   ```
   SUPABASE_URL=your_supabase_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. Run database migrations:
   ```bash
   psql -d your_database -f supabase/migrations/20240401_init.sql
   ```

5. Build the extension:
   ```bash
   npm run build
   ```

6. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` directory

## Usage

1. Click the extension icon to open the popup
2. Toggle highlight mode to select buttons
3. Click on a button to report it
4. Add notes and submit the report
5. View all reports in the reports page
6. Use search and filters to find specific reports

## Development

- `npm run build`: Build the extension
- `npm run watch`: Watch for changes and rebuild
- `npm run lint`: Run ESLint
- `npm run test`: Run tests (coming soon)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Privacy

This extension collects and processes data as described in our [Privacy Policy](PRIVACY_POLICY.md).

## Support

For support, please:
1. Check the [documentation](docs/)
2. Open an issue
3. Contact us at mohamedhabibwork@gmail.com

## Acknowledgments

- [Supabase](https://supabase.io/) for the backend
- [Chrome Extensions API](https://developer.chrome.com/docs/extensions/reference/)
- Contributors and maintainers


