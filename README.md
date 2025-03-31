# Chrome Extension Bug Reporter

A powerful Chrome extension for reporting bugs with visual element highlighting and seamless integration with Supabase for data storage.

## Features

- Visual element highlighting for bug reporting
- Interactive bug report form with steps to reproduce
- Offline support with IndexedDB
- Supabase integration for cloud storage
- Modern and responsive UI
- Comprehensive error handling and logging
- TypeScript support with strict type checking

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
   ```bash
   cp .env.example .env
   ```
   Then edit the `.env` file with your Supabase credentials and other configuration.

4. Build the extension:
   ```bash
   npm run build
   ```

5. Load the extension in Chrome:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked" and select the `dist` directory

## Configuration

### Environment Variables

The following environment variables are required:

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `ERROR_LOGGING_SERVICE_URL`: (Optional) URL for error logging service
- `NODE_ENV`: Environment (development/production)
- `DEBUG`: Enable/disable debug mode

Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

### Supabase Setup

1. Create a Supabase project at https://supabase.com
2. Create a new table called `bug_reports` with the following schema:
   ```sql
   create table bug_reports (
     id uuid primary key,
     url text not null,
     element_selector text not null,
     description text not null,
     steps_to_reproduce text[] not null,
     timestamp timestamp with time zone not null,
     status text not null,
     screenshot text
   );
   ```
3. Get your Supabase URL and anon key from the project settings
4. Add these credentials to your `.env` file

## Usage

1. Click the extension icon in Chrome to open the popup
2. Click "Start Highlighting" to begin bug reporting
3. Hover over interactive elements on the page to highlight them
4. Click an element to select it and open the bug report form
5. Fill in the bug description and steps to reproduce
6. Submit the report
7. View and manage your reports in the popup

## Development

### Project Structure

```
src/
├── content/           # Content script files
├── popup/            # Popup UI files
├── background/       # Background service worker
├── utils/           # Utility functions
└── types/           # TypeScript type definitions
```

### Available Scripts

- `npm run build` - Build the extension
- `npm run watch` - Watch for changes and rebuild
- `npm test` - Run tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:e2e` - Run end-to-end tests
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues
- `npm run format` - Format code with Prettier

### Testing

The project uses Jest for unit tests and Playwright for E2E tests. Run the test suite with:

```bash
npm test
```

### Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- [Chrome Extension Manifest V3](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Supabase](https://supabase.com)
- [TypeScript](https://www.typescriptlang.org/)
- [Webpack](https://webpack.js.org/)
