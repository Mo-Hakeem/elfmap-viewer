import * as path from 'path';
import * as vscode from 'vscode';
import { parseElf } from './parser';
import { getElfWebviewContent } from './webview';

class ElfViewProvider implements vscode.CustomReadonlyEditorProvider {
  public static readonly viewType = 'elfviewer.elfView';

  public openCustomDocument(
    uri: vscode.Uri,
    _openContext: vscode.CustomDocumentOpenContext,
    _token: vscode.CancellationToken
  ): vscode.CustomDocument {
    return { uri, dispose: () => {} };
  }

  public async resolveCustomEditor(
    document: vscode.CustomDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    webviewPanel.webview.options = { enableScripts: true };
    const fsPath = document.uri.fsPath;
    const baseName = path.basename(fsPath) || fsPath;
    webviewPanel.title = `${baseName} (elf)`;

    let initialized = false;
    const load = async () => {
      try {
        const bytes = await vscode.workspace.fs.readFile(document.uri);
        const parsed = parseElf(Buffer.from(bytes));
        if (!initialized) {
          initialized = true;
          webviewPanel.webview.html = getElfWebviewContent(parsed, baseName);
        } else {
          void webviewPanel.webview.postMessage({
            type: 'update',
            payload: { fileName: baseName, ...parsed },
          });
        }
      } catch (err) {
        initialized = false;
        webviewPanel.webview.html = `<!DOCTYPE html><body style="font-family:sans-serif;padding:16px;color:#f48771">
          Failed to parse ELF file: ${String(err).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</body>`;
      }
    };

    await load();

    const msgSub = webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'copy' && typeof msg.text === 'string') {
        await vscode.env.clipboard.writeText(msg.text);
      } else if (msg.type === 'exportFile' && typeof msg.content === 'string') {
        const ext = msg.ext === 'json' ? 'json' : 'csv';
        const target = await vscode.window.showSaveDialog({
          defaultUri: vscode.Uri.file(fsPath + '.' + ext),
          filters: { [ext.toUpperCase()]: [ext] },
        });
        if (target) {
          await vscode.workspace.fs.writeFile(target, Buffer.from(msg.content, 'utf8'));
          void vscode.window.showInformationMessage(`Exported ${target.fsPath}`);
        }
      } else if (msg.type === 'pickBaseline') {
        const picked = await vscode.window.showOpenDialog({
          canSelectMany: false,
          filters: { 'ELF / Archive': ['elf', 'axf', 'out', 'o', 'so', 'a'] },
        });
        if (picked && picked[0]) {
          try {
            const bRaw = await vscode.workspace.fs.readFile(picked[0]);
            const bParsed = parseElf(Buffer.from(bRaw));
            void webviewPanel.webview.postMessage({
              type: 'baseline',
              payload: { fileName: path.basename(picked[0].fsPath), ...bParsed },
            });
          } catch (err) {
            void vscode.window.showErrorMessage(`Failed to parse baseline: ${String(err)}`);
          }
        }
      }
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleLoad = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void load(); }, 250);
    };
    const watcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(vscode.Uri.file(path.dirname(fsPath)), baseName)
    );
    watcher.onDidChange(scheduleLoad);
    watcher.onDidCreate(scheduleLoad);

    webviewPanel.onDidDispose(() => {
      if (timer) clearTimeout(timer);
      watcher.dispose();
      msgSub.dispose();
    });
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const provider = new ElfViewProvider();
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(ElfViewProvider.viewType, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.window.registerCustomEditorProvider('elfviewer.elfOptionView', provider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );
}

export function deactivate(): void {}
