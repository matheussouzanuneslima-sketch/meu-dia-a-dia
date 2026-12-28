# Testes

Rodar antes de publicar:

    ./testes/rodar.sh            # rápido (~1 min)
    ./testes/rodar.sh completo   # tudo (~10 min)

Precisa de Node e Playwright com Chromium. Usa `dados-exemplo.json` (dados fictícios).

## No GitHub

A cada envio, o GitHub Actions (`.github/workflows/testes.yml`) roda o Biome (`biome.json`: só erros de código, como variável não declarada ou chave repetida) e depois este `rodar.sh`. O resultado aparece na aba **Actions** do repositório.
