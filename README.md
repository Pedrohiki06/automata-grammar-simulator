# AutomataLab

Aplicação web desenvolvida para a disciplina **SIN 141 — Teoria da Computação** (UFV, 2026-1). A ideia foi tirar os exercícios de autômatos e gramáticas só do papel, reunindo em um lugar só as conversões e simulações principais com uma interface simples no navegador.

## O que o sistema faz

### Autômatos Finitos (AFN / AFD) e Gramáticas Regulares

| Ação | Rota da API |
|---|---|
| Converter AFN para AFD | `POST /api/nfa-to-dfa` |
| Simular palavra no AFD | `POST /api/simulate` |
| Minimizar AFD | `POST /api/minimize` |
| Converter AFD para Gramática Regular | `POST /api/dfa-to-gr` |
| Converter Gramática Regular para AFN | `POST /api/gr-to-nfa` |
| Executar o pipeline completo | `POST /api/full-pipeline` |

### Autômato de Pilha (AP) e GLC

| Ação | Rota da API |
|---|---|
| Converter GLC para AP | `POST /api/cfg-to-pda` |
| Simular palavra no AP | `POST /api/pda-simulate` |
| Gerar AP a partir de linguagem pré-definida | `POST /api/pda-from-language` |
| Montar AP manualmente | `POST /api/pda-direct` |

**Linguagens já prontas para o AP:**
- **aⁿbⁿ** — mesma quantidade de `a`s seguida da mesma quantidade de `b`s
- **Palíndromos** — palavras iguais de trás para frente sobre `{a, b}`
- **Parênteses balanceados** — expressões com `(` e `)`
- **aⁿbᵐ** — `n` `a`s seguidos de `m` `b`s (`n, m ≥ 1`)

## Tecnologias e estrutura

Backend feito em **Python** com **Flask** (API REST) e interface em **HTML, CSS e JavaScript**.

```text
automata-grammar-simulator/
├── backend/
│   ├── app.py          # Servidor Flask (API REST)
│   ├── automata.py     # NFA, DFA, PDA (Autômato de Pilha) e CFG
│   └── grammar.py      # Gramáticas Regulares
├── frontend/
│   ├── templates/
│   │   └── index.html  # Interface principal
│   └── static/
│       ├── css/style.css
│       └── js/app.js
├── requirements.txt
├── .gitignore
└── README.md
```

## Como rodar na sua máquina

Você precisa do **Python 3.10+** e do **pip**.

1. Clone o repositório e entre na pasta:

```bash
git clone [https://github.com/Pedrohiki06/automata-grammar-simulator.git](https://github.com/Pedrohiki06/automata-grammar-simulator.git)
cd automata-grammar-simulator
```

2. Crie e ative um ambiente virtual:

**Windows (PowerShell):**

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
```

*(Se o PowerShell bloquear o script de ativação, rode `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` antes.)*

**Linux / macOS:**

```bash
python3 -m venv venv
source venv/bin/activate
```

3. Instale as dependências:

```bash
pip install -r requirements.txt
```

4. Suba o servidor a partir da raiz do projeto:

```bash
python backend/app.py
```

*(Se preferir rodar de dentro da pasta, use `cd backend` e depois `python app.py`.)*

Depois, abra `http://localhost:5000` (ou o endereço exibido no terminal) no navegador.

## Formatos de entrada

### AFN (transições)
```text
q0,a=q0,q1      # q0 lendo 'a' vai para q0 e q1
q0,b=q0
q1,b=q2
q0,=q1          # transição em vazio (ε)
```

### AFD (transições)
```text
q0,a=q1
q1,b=q2
q2,a=q2
```

### Gramática Regular
```text
S=aA
S=b
A=bS
A=ε
```

### Gramática Livre de Contexto (para AP)
```text
S=aSb
S=ab
```

### AP manual (transições)
```text
q0,a,Z=q1,AZ    # estado,entrada,topo = próximo_estado,empilha
q1,a,A=q1,AA
q1,b,A=q1,      # lado direito vazio só desempilha
q1,,Z=q2,Z      # entrada vazia = transição em vazio (ε)
```

## Autores

- Pedro Hiki Orgolini Arizawa
- Tainá Aparecida De Souza Abreu
- Gabriel Mello Lobo

Projeto desenvolvido para **SIN 141 — UFV 2026-1**.
