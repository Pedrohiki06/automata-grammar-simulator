"""
grammar.py - Módulo de Gramáticas Regulares (GR)
Converte GR -> AFN e AFN -> GR
"""

from collections import defaultdict
from automata import NFA, DFA


def _find_dead_states(dfa: DFA) -> set:
    """
    Identifica estados mortos: não-finais cujas únicas transições
    de saída apontam para si mesmos (self-loops em todos os símbolos).
    O estado '∅' gerado pela construção de subconjuntos se enquadra aqui.
    """
    dead = set()
    for state in dfa.states:
        if state in dfa.accept_states:
            continue
        # estado é morto se TODAS as transições defenidas saem e voltam para ele mesmo
        # e não existe nenhuma transição que saia para fora
        all_self = all(
            dfa.transitions.get((state, sym), state) == state
            for sym in dfa.alphabet
        )
        if all_self:
            dead.add(state)
    return dead


class RegularGrammar:
    """
    Gramática Regular (produção direita: A -> aB | a | ε)
    """

    def __init__(self, variables, terminals, productions, start_symbol):
        self.variables = set(variables)
        self.terminals = set(terminals)
        self.productions = dict(productions)
        self.start_symbol = start_symbol

    def to_nfa(self):
        """
        Converte a Gramática Regular Direita em AFN.
        Regras:
          A -> aB  =>  δ(A, a) contém B
          A -> a   =>  δ(A, a) contém qf  (estado final extra)
          A -> ε   =>  A é estado de aceitação
        """
        # Estados = variáveis + estado final extra 'qf'
        states = set(self.variables) | {'qf'}
        alphabet = set(self.terminals)
        transitions = defaultdict(set)
        accept_states = {'qf'}

        for var, prods in self.productions.items():
            for prod in prods:
                prod = prod.strip()

                # Produção vazia: variável vira estado de aceitação
                if prod in ('ε', 'epsilon', ''):
                    accept_states.add(var)

                # A -> a  (apenas terminal)
                elif len(prod) == 1 and prod in self.terminals:
                    transitions[(var, prod)].add('qf')

                # A -> aB  (terminal seguido de variável)
                elif (len(prod) == 2
                      and prod[0] in self.terminals
                      and prod[1] in self.variables):
                    transitions[(var, prod[0])].add(prod[1])

                # A -> aB  onde B pode ter nome com mais de 1 char
                # ex: A -> aS1  (terminais + variável composta)
                elif prod[0] in self.terminals:
                    rest = prod[1:]
                    if rest in self.variables:
                        transitions[(var, prod[0])].add(rest)
                    else:
                        # Tenta como sequência: só suportamos GR estrita
                        # mas registramos a transição para o estado 'qf'
                        transitions[(var, prod[0])].add('qf')

        return NFA(
            states=states,
            alphabet=alphabet,
            transitions=dict(transitions),
            initial_state=self.start_symbol,
            accept_states=accept_states
        )

    def validate(self):
        errors = []
        if self.start_symbol not in self.variables:
            errors.append(f"Símbolo inicial '{self.start_symbol}' não está nas variáveis")

        for var, prods in self.productions.items():
            if var not in self.variables:
                errors.append(f"Variável '{var}' não declarada")
            for prod in prods:
                if prod in ('ε', 'epsilon', ''):
                    continue
                if len(prod) == 1:
                    if prod not in self.terminals:
                        errors.append(f"Terminal '{prod}' em '{var} -> {prod}' não declarado")
                elif len(prod) == 2:
                    if prod[0] not in self.terminals:
                        errors.append(f"Símbolo '{prod[0]}' em '{var} -> {prod}' não é terminal")
                    if prod[1] not in self.variables:
                        errors.append(f"Símbolo '{prod[1]}' em '{var} -> {prod}' não é variável")
                elif len(prod) > 2:
                    # Permite nomes de variável com mais de 1 caractere (ex: S1, A0)
                    if prod[0] not in self.terminals:
                        errors.append(f"Símbolo '{prod[0]}' em '{var} -> {prod}' não é terminal")
                    elif prod[1:] not in self.variables:
                        errors.append(f"Variável '{prod[1:]}' em '{var} -> {prod}' não declarada")
        return errors

    def to_dict(self):
        return {
            'variables': list(self.variables),
            'terminals': list(self.terminals),
            'productions': self.productions,
            'start_symbol': self.start_symbol
        }

    @staticmethod
    def from_dict(data):
        return RegularGrammar(
            variables=data['variables'],
            terminals=data['terminals'],
            productions=data['productions'],
            start_symbol=data['start_symbol']
        )

    @staticmethod
    def from_dfa(dfa: DFA):
        """
        Converte AFD em Gramática Regular Direita.

        Regras de construção:
          δ(A, a) = B  e B não é estado morto  =>  A -> aB
          δ(A, a) = B  e B é estado de aceitação  =>  A -> a   (produção terminal)
          estado inicial é de aceitação  =>  S -> ε

        Estados mortos (self-loops em todos os símbolos, não-finais)
        são excluídos das variáveis e das produções — transições que
        apontam para eles não geram produções na GR.
        """
        dead_states = _find_dead_states(dfa)

        # Variáveis da GR = estados do AFD excluindo estados mortos
        variables = dfa.states - dead_states
        terminals = set(dfa.alphabet)
        productions = defaultdict(list)

        for (state, symbol), target in dfa.transitions.items():
            # Ignora transições originadas em estados mortos
            if state in dead_states:
                continue
            # Ignora transições que apontam para estado morto (não geram produção)
            if target in dead_states:
                continue

            # A -> aB  (transição para estado não-morto, não-final)
            if target not in dfa.accept_states:
                productions[state].append(f"{symbol}{target}")
            else:
                # Destino é estado de aceitação: gera A -> aB E A -> a
                productions[state].append(f"{symbol}{target}")
                productions[state].append(symbol)

        # Estado inicial que também é de aceitação: S -> ε
        if dfa.initial_state in dfa.accept_states:
            productions[dfa.initial_state].append('ε')

        return RegularGrammar(
            variables=variables,
            terminals=terminals,
            productions=dict(productions),
            start_symbol=dfa.initial_state
        )
