"""
app.py - Servidor Flask (API REST)
Endpoints para todas as operações de autômatos: AFN, AFD, GR e Autômato de Pilha (AP)
"""

from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import traceback

from automata import NFA, DFA
from grammar import RegularGrammar

app = Flask(
    __name__,
    template_folder='../frontend/templates',
    static_folder='../frontend/static'
)
CORS(app)


# ─── Rota principal ──────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')


# ─── AFN -> AFD ──────────────────────────────────────────────────────────────

@app.route('/api/nfa-to-dfa', methods=['POST'])
def nfa_to_dfa():
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'Nenhum dado recebido'}), 400
        if not data.get('states'):
            return jsonify({'success': False, 'error': 'Lista de estados vazia'}), 400
        if not data.get('initial_state'):
            return jsonify({'success': False, 'error': 'Estado inicial não definido'}), 400
        nfa = NFA.from_dict(data)
        dfa = nfa.to_dfa()
        return jsonify({'success': True, 'dfa': dfa.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e), 'trace': traceback.format_exc()}), 400


# ───   mular palavra ─────────────────────────────────────────────────────────

@app.route('/api/simulate', methods=['POST'])
def simulate():
    try:
        data = request.json
        if not data or 'dfa' not in data:
            return jsonify({'success': False, 'error': 'AFD não fornecido'}), 400
        dfa = DFA.from_dict(data['dfa'])
        word = data.get('word', '')
        accepted, path, error = dfa.simulate(word)
        return jsonify({
            'success': True,
            'accepted': accepted,
            'path': path,
            'word': word,
            'error': error
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── Minimizar AFD ───────────────────────────────────────────────────────────

@app.route('/api/minimize', methods=['POST'])
def minimize():
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'Nenhum dado recebido'}), 400
        if not data.get('states'):
            return jsonify({'success': False, 'error': 'Lista de estados vazia'}), 400
        dfa = DFA.from_dict(data)
        minimized = dfa.minimize()
        return jsonify({'success': True, 'dfa': minimized.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── AFD -> GR ───────────────────────────────────────────────────────────────

@app.route('/api/dfa-to-gr', methods=['POST'])
def dfa_to_gr():
    try:
        data = request.json
        if not data or not data.get('states'):
            return jsonify({'success': False, 'error': 'AFD inválido ou vazio'}), 400
        dfa = DFA.from_dict(data)
        gr = RegularGrammar.from_dfa(dfa)
        return jsonify({'success': True, 'grammar': gr.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── GR -> AFN ───────────────────────────────────────────────────────────────

@app.route('/api/gr-to-nfa', methods=['POST'])
def gr_to_nfa():
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'Nenhum dado recebido'}), 400
        gr = RegularGrammar.from_dict(data)
        errors = gr.validate()
        if errors:
            return jsonify({'success': False, 'error': ' | '.join(errors)}), 400
        nfa = gr.to_nfa()
        return jsonify({'success': True, 'nfa': nfa.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── AFN -> GR (direto, via conversão interna AFN→AFD→GR) ───────────────────

@app.route('/api/nfa-to-gr', methods=['POST'])
def nfa_to_gr():
    """Converte AFN diretamente para Gramática Regular (AFN → AFD → GR internamente)."""
    try:
        data = request.json
        if not data:
            return jsonify({'success': False, 'error': 'Nenhum dado recebido'}), 400
        if not data.get('states'):
            return jsonify({'success': False, 'error': 'Lista de estados vazia'}), 400
        if not data.get('initial_state'):
            return jsonify({'success': False, 'error': 'Estado inicial não definido'}), 400
        nfa = NFA.from_dict(data)
        dfa = nfa.to_dfa()
        gr = RegularGrammar.from_dfa(dfa)
        return jsonify({'success': True, 'grammar': gr.to_dict(), 'dfa': dfa.to_dict()})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── Pipeline completo AFN->AFD->GR ──────────────────────────────────────────

@app.route('/api/full-pipeline', methods=['POST'])
def full_pipeline():
    try:
        data = request.json
        if not data or not data.get('states'):
            return jsonify({'success': False, 'error': 'AFN inválido ou vazio'}), 400
        nfa = NFA.from_dict(data)
        dfa = nfa.to_dfa()
        minimized = dfa.minimize()
        gr = RegularGrammar.from_dfa(minimized)

        return jsonify({
            'success': True,
            'nfa': nfa.to_dict(),
            'dfa': dfa.to_dict(),
            'minimized_dfa': minimized.to_dict(),
            'grammar': gr.to_dict()
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400


# ─── Health check ─────────────────────────────────────────────────────────────

@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'message': 'AutomataLab API rodando!'})


if __name__ == '__main__':
    import webbrowser, threading
    url = 'http://localhost:5000'
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    print(f'\n  ✓  AutomataLab disponível em {url}\n  → Abrindo o navegador automaticamente...\n')
    app.run(debug=False, host='0.0.0.0', port=5000)
