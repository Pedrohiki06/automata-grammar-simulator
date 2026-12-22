"""
automata.py - Módulo principal de autômatos
Contém: AFN, AFD, conversão AFN->AFD, minimização de AFD, Autômato de Pilha (AP)

Lógica da NFA segue exatamente o modelo do professor (af.py / afn.py):
  - epsilon representado pela string vazia '' nas transições
  - E(estados) = ε-fechamento (igual ao método E do professor)
  - aceita() = mesma lógica do professor, corrigido o bug de QA = novos
"""

from collections import defaultdict, deque


class NFA:
    """Autômato Finito Não-determinístico (AFN)"""

    def __init__(self, states, alphabet, transitions, initial_state, accept_states):
        self.states = set(states)
        self.alphabet = set(alphabet)
        # transitions: dict { (state, symbol): set_of_states }
        # epsilon usa '' como chave de símbolo
        self.transitions = {}
        for (state, symbol), targets in transitions.items():
            self.transitions[(state, symbol)] = set(targets)
        self.initial_state = initial_state
        self.accept_states = set(accept_states)

    # ── ε-fechamento ─────────────────────────────

    def E(self, estados):
        """Retorna o ε-fechamento do conjunto de estados."""
        S = set(estados)
        nao_explorados = list(estados)
        while nao_explorados:
            q = nao_explorados.pop()
            # epsilon usa '' como chave
            for prox in self.transitions.get((q, ''), set()):
                if prox not in S:
                    S.add(prox)
                    nao_explorados.append(prox)
        return S

    # alias usado internamente na conversão AFN→AFD
    def epsilon_closure(self, estados):
        return frozenset(self.E(estados))

    # ── Movimento por símbolo ─────────────────────────────────────────────────

    def move(self, estados, symbol):
        """Retorna os estados alcançáveis de 'estados' lendo 'symbol' (sem epsilon)."""
        result = set()
        for q in estados:
            result |= self.transitions.get((q, symbol), set())
        return result

    # ── Aceita cadeia ────────────

    def aceita(self, cadeia):
        """
        Simula o AFN na cadeia.
        Retorna (aceita: bool, erro: str|None)
        """
        QA = self.E({self.initial_state})   # estados ativos iniciais com ε-fecho
        for s in cadeia:
            novos = set()
            for q in QA:
                if (q, s) in self.transitions:
                    novos |= self.E(self.transitions[(q, s)])
            QA = novos                      # CORREÇÃO: atualiza QA fora do for q
            if not QA:
                return False, None          # nenhum estado ativo → rejeita cedo
        accepted = len(QA & self.accept_states) > 0
        return accepted, None

    # ── Conversão AFN → AFD (construção de subconjuntos) ─────────────────────

    def to_dfa(self):
        initial_closure = self.epsilon_closure({self.initial_state})
        dfa_states = {}
        dfa_transitions = {}
        dfa_accept = set()
        unprocessed = deque([initial_closure])

        def state_name(fs):
            members = sorted(fs)
            if not members:
                return '∅'
            return '{' + ','.join(members) + '}'

        dfa_states[initial_closure] = state_name(initial_closure)

        # símbolos reais (sem epsilon)
        real_alphabet = self.alphabet - {''}

        while unprocessed:
            current = unprocessed.popleft()
            current_name = dfa_states[current]

            for symbol in sorted(real_alphabet):
                moved = self.move(current, symbol)
                closure = self.epsilon_closure(moved)

                if not closure:
                    dead = frozenset({'∅'})
                    if dead not in dfa_states:
                        dfa_states[dead] = '∅'
                        unprocessed.append(dead)
                    dfa_transitions[(current_name, symbol)] = '∅'
                else:
                    if closure not in dfa_states:
                        dfa_states[closure] = state_name(closure)
                        unprocessed.append(closure)
                    dfa_transitions[(current_name, symbol)] = dfa_states[closure]

            if current & self.accept_states:
                dfa_accept.add(current_name)

        return DFA(
            states=set(dfa_states.values()),
            alphabet=real_alphabet,
            transitions=dfa_transitions,
            initial_state=dfa_states[initial_closure],
            accept_states=dfa_accept
        )

    # ── Serialização ─────────────────────────────────────────────────────────

    def to_dict(self):
        trans = {}
        for (s, sym), targets in self.transitions.items():
            trans[f"{s},{sym}"] = list(targets)
        return {
            'states': list(self.states),
            'alphabet': list(self.alphabet),
            'transitions': trans,
            'initial_state': self.initial_state,
            'accept_states': list(self.accept_states)
        }

    @staticmethod
    def from_dict(data):
        transitions = {}
        for key, targets in data['transitions'].items():
            state, symbol = key.split(',', 1)
            transitions[(state, symbol)] = set(targets)
        return NFA(
            states=data['states'],
            alphabet=data['alphabet'],
            transitions=transitions,
            initial_state=data['initial_state'],
            accept_states=data['accept_states']
        )


class DFA:
    """Autômato Finito Determinístico (AFD)"""

    def __init__(self, states, alphabet, transitions, initial_state, accept_states):
        self.states = set(states)
        self.alphabet = set(alphabet)
        self.transitions = dict(transitions)
        self.initial_state = initial_state
        self.accept_states = set(accept_states)

    # ── Aceita cadeia ──────────────────────────

    def aceita(self, cadeia):
        """
        Simula o AFD na cadeia.
        Retorna (aceita: bool, erro: str|None)
        """
        qA = self.initial_state
        for s in cadeia:
            if s not in self.alphabet:
                return False, f"Símbolo '{s}' não está no alfabeto"
            qA = self.transitions.get((qA, s))
            if qA is None:
                return False, "Transição indefinida (estado morto)"
        return qA in self.accept_states, None

    # alias para compatibilidade com o endpoint /api/simulate
    def simulate(self, word):
        """
        Simula e devolve (aceita, caminho, erro) — caminho = lista de estados visitados.
        """
        current = self.initial_state
        path = [current]
        for symbol in word:
            if symbol not in self.alphabet:
                return False, path, f"Símbolo '{symbol}' não está no alfabeto"
            current = self.transitions.get((current, symbol))
            if current is None:
                return False, path, "Transição indefinida (estado morto)"
            path.append(current)
        accepted = current in self.accept_states
        return accepted, path, None

    # ── Minimização (algoritmo de Hopcroft) ───────────────────────────────────

    def minimize(self):
        reachable = self._reachable_states()
        dead = self._dead_states()
        reachable = reachable - dead
        states = reachable
        accept = self.accept_states & states
        non_accept = states - accept

        if not accept:
            return DFA(
                states={'q0'},
                alphabet=self.alphabet,
                transitions={},
                initial_state='q0',
                accept_states=set()
            )

        partitions = []
        if accept:
            partitions.append(frozenset(accept))
        if non_accept:
            partitions.append(frozenset(non_accept))

        dead_state = None
        for state in list(states):
            for sym in self.alphabet:
                if (state, sym) not in self.transitions:
                    if dead_state is None:
                        dead_state = '__dead__'
                        states = states | {dead_state}
                        non_accept = non_accept | {dead_state}
                        partitions = []
                        if accept:
                            partitions.append(frozenset(accept))
                        if non_accept:
                            partitions.append(frozenset(non_accept))

        def get_partition(state, parts):
            for i, part in enumerate(parts):
                if state in part:
                    return i
            return -1

        changed = True
        while changed:
            changed = False
            new_partitions = []
            for part in partitions:
                split = defaultdict(set)
                for state in part:
                    sig = tuple(
                        get_partition(
                            self.transitions.get((state, sym), dead_state),
                            partitions
                        )
                        for sym in sorted(self.alphabet)
                    )
                    split[sig].add(state)
                if len(split) > 1:
                    changed = True
                for group in split.values():
                    new_partitions.append(frozenset(group))
            partitions = new_partitions

        def rep(part):
            return sorted(part)[0]

        new_states = set()
        new_transitions = {}
        new_accept = set()
        state_to_part = {}

        for part in partitions:
            r = rep(part)
            for s in part:
                state_to_part[s] = r
            new_states.add(r)
            if part & accept:
                new_accept.add(r)

        for part in partitions:
            r = rep(part)
            for sym in sorted(self.alphabet):
                target = self.transitions.get((r, sym), dead_state)
                if target == dead_state and dead_state not in state_to_part:
                    continue
                if target is not None and target in state_to_part:
                    new_transitions[(r, sym)] = state_to_part[target]

        new_initial = state_to_part.get(self.initial_state, self.initial_state)

        return DFA(
            states=new_states - ({dead_state} if dead_state else set()),
            alphabet=self.alphabet,
            transitions={k: v for k, v in new_transitions.items() if v != dead_state},
            initial_state=new_initial,
            accept_states=new_accept
        )
    
    def _dead_states(self):
        from collections import defaultdict
        reverse = defaultdict(set)
        for (state, sym), target in self.transitions.items():
            reverse[target].add(state)
        visited = set(self.accept_states)
        queue = deque(self.accept_states)
        while queue:
            s = queue.popleft()
            for prev in reverse[s]:
                if prev not in visited:
                    visited.add(prev)
                    queue.append(prev)
        return self.states - visited

    def _reachable_states(self):
        visited = set()
        queue = deque([self.initial_state])
        while queue:
            state = queue.popleft()
            if state in visited:
                continue
            visited.add(state)
            for sym in self.alphabet:
                nxt = self.transitions.get((state, sym))
                if nxt and nxt not in visited:
                    queue.append(nxt)
        return visited

    # ── Serialização ─────────────────────────────────────────────────────────

    def to_dict(self):
        trans = {}
        for (s, sym), target in self.transitions.items():
            trans[f"{s},{sym}"] = target
        return {
            'states': list(self.states),
            'alphabet': list(self.alphabet),
            'transitions': trans,
            'initial_state': self.initial_state,
            'accept_states': list(self.accept_states)
        }

    @staticmethod
    def from_dict(data):
        transitions = {}
        for key, target in data['transitions'].items():
            state, symbol = key.split(',', 1)
            transitions[(state, symbol)] = target
        return DFA(
            states=data['states'],
            alphabet=data['alphabet'],
            transitions=transitions,
            initial_state=data['initial_state'],
            accept_states=data['accept_states']
        )

