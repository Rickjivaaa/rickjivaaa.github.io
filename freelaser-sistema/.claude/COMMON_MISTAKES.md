# Common Mistakes

**⚠️ CRITICAL - Read at session start**

Adicione aqui só bugs que já custaram mais de 1 hora (máximo ~5).

---

## Top Critical Mistakes

### 1. [Adicionar o primeiro erro]

**Symptom**:
**Check**:
**Fix**:

---

## Regras que já estão no README (não quebrar)

- **Nunca trocar `CPF_SECRET`** depois de publicar: os CPFs gravados ficam ilegíveis e a regra "uma jogada por CPF" quebra.
- **Webhook do Mercado Pago**: nunca confiar no corpo; consultar o pagamento na API e manter idempotência (`PaymentEvent`).
- **Contas de demonstração**: trocar ou apagar antes de publicar.

---

**Last Updated**: 2026-11-04
