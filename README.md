# AutomataLab — SIN 141 Teoria da Computação

Sistema web completo para implementação dos conceitos de Teoria da Computação.

## Estrutura do Projeto

```
automata_project/
├── backend/
│   ├── app.py          # Servidor Flask (API REST)
│   ├── automata.py     # NFA, DFA, PDA (Autômato de Pilha), CFG
│   └── grammar.py      # Gramáticas Regulares
├── frontend/
│   ├── templates/
│   │   └── index.html  # Interface principal
│   └── static/
│       ├── css/style.css
│       └── js/app.js
├── requirements.txt
└── README.md
```

## Como Rodar no VS Code

### 1. Pré-requisitos
- Python 3.10+
- pip

### 2. Instalar dependências
```bash
pip install -r requirements.txt
```

### 3. Rodar o servidor (a partir da raiz do projeto)
```bash
cd backend
python app.py
```

### 4. Acessar no navegador
```
http://localhost:5000
```

---

## Funcionalidades

### AFN / AFD
| Funcionalidade | Rota API |
|---|---|
| AFN → AFD | `POST /api/nfa-to-dfa` |
| Simular palavra no AFD | `POST /api/simulate` |
| Minimizar AFD | `POST /api/minimize` |
| AFD → Gramática Regular | `POST /api/dfa-to-gr` |
| Gramática Regular → AFN | `POST /api/gr-to-nfa` |
| Pipeline completo | `POST /api/full-pipeline` |

### Autômato de Pilha (AP)
| Funcionalidade | Rota API |
|---|---|
| GLC → AP | `POST /api/cfg-to-pda` |
| Simular palavra no AP | `POST /api/pda-simulate` |
| Gerar AP de linguagem pré-definida | `POST /api/pda-from-language` |
| AP manual | `POST /api/pda-direct` |

---

## Formatos de Entrada

### AFN (Transições)
```
q0,a=q0,q1      ← q0 com 'a' vai para q0 e q1
q0,b=q0
q1,b=q2
q0,=q1          ← epsilon-transição
```

### AFD (Transições)
```
q0,a=q1
q1,b=q2
q2,a=q2
```

### Gramática Regular
```
S=aA
S=b
A=bS
A=ε
```

### Gramática Livre de Contexto (para AP)
```
S=aSb
S=ab
```

### AP Manual (Transições)
```
q0,a,Z=q1,AZ    ← estado,entrada,topo = próx_estado,push
q1,a,A=q1,AA
q1,b,A=q1,      ← push vazio = desempilha sem empilhar
q1,,Z=q2,Z      ← entrada vazia = ε-transição
```

---

## Linguagens Pré-definidas (Autômato de Pilha)

- **aⁿbⁿ** — mesma quantidade de a's e b's
- **Palíndromos** — palavras iguais ao contrário sobre {a,b}
- **Parênteses balanceados** — expressões com `(` e `)`
- **aⁿbᵐ** — n a's seguido de m b's (n,m ≥ 1)

---

## Autores
Projeto SIN 141 — UFV 2026-1
