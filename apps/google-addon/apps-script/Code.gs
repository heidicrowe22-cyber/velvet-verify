/**
 * @fileoverview VeriText Google Docs Add-on - Apps Script Backend
 *
 * Handles:
 * - Homepage card (opens sidebar)
 * - Document text extraction
 * - Optional inline text highlighting (on-demand)
 * - Auth token management
 */

/**
 * Called when the add-on is opened. Shows the opener card.
 * @return {CardService.Card} The card to display.
 */
function onHomepage() {
  return createOpenerCard('Open the VeriText side panel to start analyzing text.');
}

/**
 * Called when document selection changes.
 * @param {Object} event The event object.
 * @return {CardService.Card} Updated card or null.
 */
function onSelectionChanged(event) {
  // Could return contextual card for selection-based analysis
  return null;
}

/**
 * Creates the opener card with a button to launch the sidebar.
 * @param {string} message Optional message to display.
 * @return {CardService.Card} The card to display.
 */
function createOpenerCard(message) {
  const card = CardService.newCardBuilder();

  card.setHeader(
    CardService.newCardHeader()
      .setTitle('VeriText AI Detector')
      .setSubtitle('Detect AI-generated content')
      .setImageUrl('https://cdn.veritext.app/google-addon/icon.png')
  );

  const section = CardService.newCardSection();

  if (message) {
    section.addWidget(
      CardService.newTextParagraph().setText(message)
    );
  }

  section.addWidget(
    CardService.newTextButton()
      .setText('Open Side Panel')
      .setOnClickAction(
        CardService.newAction()
          .setFunctionName('openSidebar')
      )
  );

  card.addSection(section);

  return card.build();
}

/**
 * Opens the HTML sidebar with the React app.
 */
function openSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('sidebar')
    .setTitle('VeriText AI Detector')
    .setWidth(380);

  DocumentApp.getUi()
    .showSidebar(html);
}

/**
 * Returns the full text of the active document body.
 * Called by the React sidebar via google.script.run.
 * @return {string} The document body text.
 */
function getDocumentText() {
  const doc = DocumentApp.getActiveDocument();
  const body = doc.getBody();
  return body.getText();
}

/**
 * Returns selected text from the document.
 * @return {string} The selected text, or empty string if nothing selected.
 */
function getSelectedText() {
  const selection = DocumentApp.getActiveDocument().getSelection();
  if (!selection) return '';

  const elements = selection.getRangeElements();
  return elements.map(function (el) {
    return el.getElement().asText().getText();
  }).join('\n');
}

/**
 * Applies background color highlights to matching text ranges.
 * Called on-demand when user toggles "Show in document."
 * @param {Array<{text: string, score: number}>} sentences Array of sentences with scores.
 */
function applyHighlights(sentences) {
  const doc = DocumentApp.getActiveDocument();
  const body = doc.getBody();

  sentences.forEach(function (sentence) {
    var searchResult = body.findText(sentence.text);
    if (searchResult) {
      var element = searchResult.getElement().asText();
      var start = searchResult.getStartOffset();
      var end = searchResult.getEndOffsetInclusive();

      var hexColor;
      if (sentence.score < 0.3) hexColor = '#4CAF50';    // green - human
      else if (sentence.score < 0.7) hexColor = '#FFC107'; // yellow - uncertain
      else if (sentence.score < 0.9) hexColor = '#FF9800'; // orange - likely AI
      else hexColor = '#F44336';                            // red - almost certainly AI

      element.setBackgroundColor(start, end, hexColor);
    }
  });
}

/**
 * Removes all highlights from the document body.
 */
function clearHighlights() {
  const doc = DocumentApp.getActiveDocument();
  const body = doc.getBody();
  const text = body.editAsText();
  // Setting background to null removes the color
  // We walk through all paragraph elements
  var paragraphs = body.getParagraphs();
  paragraphs.forEach(function (para) {
    var textObj = para.editAsText();
    textObj.setBackgroundColor(null);
  });
}

/**
 * Stores an auth token in user properties for the sidebar to use.
 * @param {string} token The JWT token to store.
 */
function storeAuthToken(token) {
  PropertiesService.getUserProperties()
    .setProperty('VERITEXT_JWT', token);
}

/**
 * Retrieves the stored auth token.
 * @return {string} The stored JWT token or empty string.
 */
function getAuthToken() {
  return PropertiesService.getUserProperties()
    .getProperty('VERITEXT_JWT') || '';
}

/**
 * Makes an HTTP POST to the cloud API for detection.
 * Used when the sidebar cannot reach localhost.
 * @param {string} text The document text to analyze.
 * @return {string} JSON string of the detection result.
 */
function cloudDetect(text) {
  const token = getAuthToken();
  const url = 'https://api.veritext.app/api/v1/detect';

  const options = {
    method: 'post',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    payload: JSON.stringify({
      text: text,
      metadata: {
        source: 'gdocs',
        filename: DocumentApp.getActiveDocument().getName(),
      },
    }),
    muteHttpExceptions: true,
  };

  try {
    const response = UrlFetchApp.fetch(url, options);
    const code = response.getResponseCode();

    if (code === 200) {
      return response.getContentText();
    } else {
      return JSON.stringify({
        error: { code: 'CLOUD_ERROR', message: 'Cloud API returned ' + code },
      });
    }
  } catch (e) {
    return JSON.stringify({
      error: { code: 'NETWORK_ERROR', message: e.message },
    });
  }
}

/**
 * Gets the document name/title.
 * @return {string} The document name.
 */
function getDocumentName() {
  return DocumentApp.getActiveDocument().getName();
}

/**
 * On install trigger - sets up the add-on.
 */
function onInstall() {
  onHomepage();
}