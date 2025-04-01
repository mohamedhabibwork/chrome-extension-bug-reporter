const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const Dotenv = require('dotenv-webpack');

module.exports = {
  mode: 'development',
  entry: {
    popup: './src/popup.js',
    content: './src/content.js',
    background: './src/background.js',
    reports: './src/reports.js'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true,
    iife: true
  },
  module: {
    rules: [
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', {
                targets: {
                  chrome: '58'
                },
                modules: false,
                useBuiltIns: 'usage',
                corejs: 3
              }]
            ]
          }
        }
      }
    ]
  },
  resolve: {
    extensions: ['.js']
  },
  plugins: [
    new Dotenv({
      path: '.env',
      safe: true, // load .env.example
      systemvars: true, // load all system variables
      silent: false, // show warnings
      defaults: true, // load .env.defaults
      allowEmptyValues: true,
      prefix: 'import.meta.env.' // prefix for environment variables
    }),
    new CopyPlugin({
      patterns: [
        { from: 'public', to: '.' },
        { from: 'manifest.json', to: '.' },
      ]
    })
  ],
  optimization: {
    minimize: false,
    moduleIds: 'named',
    chunkIds: 'named'
  },
  devtool: 'source-map'
}; 