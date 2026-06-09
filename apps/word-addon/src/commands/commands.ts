/**
 * VeriText Word Add-in Commands
 * Handles ribbon button actions (e.g., opening the task pane).
 */

Office.onReady((info) => {
  if (info.host === Office.HostType.Word) {
    // Register any command functions needed
    console.log('[VeriText] Commands loaded');
  }
});