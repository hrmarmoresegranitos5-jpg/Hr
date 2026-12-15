# Helena Connect (Android)

Assistente digital nativo da HR Mármores, selecionável no lugar do Gemini
(Configurações → Apps padrão → App de assistente digital).

## Fase 1 — teste de compatibilidade (esta versão)
- `HelenaService` / `HelenaSession`: a Helena aparece como assistente do Android.
- `AssistActivity`: abre pelo assistente, por `VOICE_COMMAND` e por mãos-livres Bluetooth;
  abre o áudio de voz do relógio (HFP/SCO), ouve em pt-BR e responde em voz no relógio.
- Registro de cada acionamento na tela inicial do app, para saber por onde o relógio chamou.

## Próximas fases
- Inteligência: enviar o texto para `/helena/api` do worker (mesmas ferramentas da Helena).
- Voz em tempo real e resposta com a voz da Helena.

O APK é compilado pelo GitHub Actions (`.github/workflows/helena-connect-apk.yml`) no branch `helena-connect`.
