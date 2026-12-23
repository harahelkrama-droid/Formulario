# Especificação de Segurança — Votação Tier List & Top 3

## Invariantes de Dados
1. **Janela de Votação no Servidor:** Novos documentos em `/votos/{votoId}` só podem ser criados enquanto `request.time <= 2026-12-26T23:59:59-03:00` (`2026-12-27T02:59:59Z`).
2. **Integridade Temporal:** `created_at` deve ser exatamente `request.time` (carimbo do servidor).
3. **Validação Estrita de Campos:** Apenas as chaves `usuario_nome`, `created_at`, `total_votos`, `contagem_jogos` e `escolhas` são permitidas (bloqueio de campos fantasmas / shadow fields).
4. **Limites de Tamanho:** `usuario_nome` é `null` ou string com até 120 caracteres. `votoId` deve casar com `^[a-zA-Z0-9_\-]+$` e ter no máximo 128 caracteres.
5. **Escopo de Leitura / Exclusão:** `get`, `list`, `update` e `delete` são proibidos para visitantes públicos; apenas o administrador autenticado com e-mail verificado (`harahelguilherme@gmail.com`) pode ler e remover votos.
6. **Imutabilidade:** Nenhum visitante pode alterar (`update`) ou apagar (`delete`) votos após o envio.

## 12 Payloads Maliciosos ("Dirty Dozen") Esperados como PERMISSION_DENIED
1. **Envio pós-prazo:** `create` em `/votos/voto-tardio` com `request.time` após `2026-12-27T02:59:59Z`.
2. **Campo fantasma (shadow field):** `create` incluindo `isAdmin: true` ou `verified: true`.
3. **ID malformado / Poisoning:** `create` em `/votos/abc$bad` ou ID com > 128 caracteres.
4. **Timestamp falsificado:** `create` com `created_at` do cliente diferente de `request.time`.
5. **Nickname gigante:** `create` com `usuario_nome` de 5000 caracteres.
6. **Tipo inválido em `usuario_nome`:** `create` com `usuario_nome: 12345`.
7. **Voto vazio ou acima do limite:** `create` com `total_votos: 0` ou `total_votos: 999`.
8. **Chave extra em `escolhas`:** `create` com `escolhas: { genshin: {}, endfield: {}, lol: {}, hack: {} }`.
9. **Chave faltando em `escolhas`:** `create` sem `lol` ou sem `genshin`.
10. **Leitura pública / Scraping:** `list` ou `get` em `/votos` sem autenticação de administrador.
11. **E-mail admin não verificado:** `list` em `/votos` com `email: "harahelguilherme@gmail.com"` e `email_verified: false`.
12. **Alteração de voto existente:** `update` ou `delete` em `/votos/voto-1` por visitante não autenticado.
