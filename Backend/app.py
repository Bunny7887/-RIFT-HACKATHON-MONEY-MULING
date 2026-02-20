from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import pandas as pd
import networkx as nx
import numpy as np
from datetime import datetime, timedelta
import os
import uuid
import json
import time
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

ALLOWED_EXTENSIONS = {'csv'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

class FraudDetector:
    def __init__(self, df):
        self.df = df
        self.G = nx.DiGraph()
        self.suspicious_accounts = []
        self.fraud_rings = []
        self.start_time = time.time()
        
    def build_graph(self):
        """Build directed graph from transactions"""
        for _, row in self.df.iterrows():
            self.G.add_edge(
                row['sender_id'], 
                row['receiver_id'], 
                amount=row['amount'],
                timestamp=row['timestamp'],
                transaction_id=row['transaction_id']
            )
    
    def detect_cycles(self):
        """Detect cycles of length 3-5"""
        cycles = []
        try:
            all_cycles = list(nx.simple_cycles(self.G))
            # Filter cycles by length 3-5
            for cycle in all_cycles:
                if 3 <= len(cycle) <= 5:
                    cycles.append(cycle)
        except:
            pass
        return cycles
    
    def detect_smurfing(self):
        """Detect fan-in/fan-out patterns within 72 hours"""
        smurfing_patterns = []
        
        # Convert timestamps
        self.df['timestamp'] = pd.to_datetime(self.df['timestamp'])
        
        # Fan-out: one sender to many receivers
        fan_out = self.df.groupby('sender_id').agg({
            'receiver_id': 'nunique',
            'timestamp': lambda x: (x.max() - x.min()).total_seconds() / 3600
        }).reset_index()
        
        fan_out.columns = ['account_id', 'unique_receivers', 'time_span_hours']
        fan_out = fan_out[
            (fan_out['unique_receivers'] >= 5) & 
            (fan_out['time_span_hours'] <= 72)
        ]
        
        for _, row in fan_out.iterrows():
            smurfing_patterns.append({
                'account_id': row['account_id'],
                'pattern': 'fan_out',
                'metrics': {
                    'unique_receivers': int(row['unique_receivers']),
                    'time_span_hours': float(row['time_span_hours'])
                }
            })
        
        # Fan-in: many senders to one receiver
        fan_in = self.df.groupby('receiver_id').agg({
            'sender_id': 'nunique',
            'timestamp': lambda x: (x.max() - x.min()).total_seconds() / 3600
        }).reset_index()
        
        fan_in.columns = ['account_id', 'unique_senders', 'time_span_hours']
        fan_in = fan_in[
            (fan_in['unique_senders'] >= 5) & 
            (fan_in['time_span_hours'] <= 72)
        ]
        
        for _, row in fan_in.iterrows():
            smurfing_patterns.append({
                'account_id': row['account_id'],
                'pattern': 'fan_in',
                'metrics': {
                    'unique_senders': int(row['unique_senders']),
                    'time_span_hours': float(row['time_span_hours'])
                }
            })
        
        return smurfing_patterns
    
    def detect_layered_shells(self):
        """Detect chains of 3+ hops with intermediate accounts"""
        layered_patterns = []
        
        # Find all simple paths of length 3-5
        nodes = list(self.G.nodes())
        for source in nodes[:50]:  # Limit for performance
            try:
                paths = nx.simple_paths.all_simple_paths(
                    self.G, source, cutoff=4
                )
                for path in paths:
                    if 3 <= len(path) <= 5:
                        # Check if intermediate accounts have low transaction count
                        intermediate_accounts = path[1:-1]
                        is_layered = True
                        for acc in intermediate_accounts:
                            if self.G.degree(acc) > 4:  # Not a shell if many transactions
                                is_layered = False
                                break
                        
                        if is_layered:
                            layered_patterns.append({
                                'path': path,
                                'length': len(path)
                            })
            except:
                continue
        
        return layered_patterns
    
    def calculate_suspicion_score(self, account_id, patterns):
        """Calculate suspicion score based on detected patterns"""
        score = 0
        detected_patterns = []
        
        # Cycle detection
        if patterns.get('in_cycle'):
            score += 40
            detected_patterns.append('cycle_length_' + str(patterns['cycle_length']))
        
        # Smurfing detection
        if patterns.get('smurfing'):
            if patterns['smurfing_type'] == 'fan_out':
                score += 30
                detected_patterns.append('smurfing_fan_out')
            else:
                score += 30
                detected_patterns.append('smurfing_fan_in')
        
        # Layered shell detection
        if patterns.get('layered_shell'):
            score += 25
            detected_patterns.append('layered_shell')
        
        # High velocity (many transactions)
        if patterns.get('transaction_count', 0) > 10:
            score += 20
            detected_patterns.append('high_velocity')
        
        # Large amounts
        if patterns.get('avg_amount', 0) > 10000:
            score += 15
            detected_patterns.append('large_amounts')
        
        # Normalize to 0-100
        score = min(100, score)
        
        return round(score, 1), detected_patterns
    
    def detect(self):
        """Run all detection algorithms"""
        self.build_graph()
        
        # Detect cycles
        cycles = self.detect_cycles()
        
        # Detect smurfing
        smurfing = self.detect_smurfing()
        
        # Detect layered shells
        layered = self.detect_layered_shells()
        
        # Create rings
        ring_counter = 1
        account_rings = {}
        
        # Process cycles
        for cycle in cycles:
            ring_id = f"RING_{str(ring_counter).zfill(3)}"
            ring_counter += 1
            
            for acc in cycle:
                if acc not in account_rings:
                    account_rings[acc] = {
                        'ring_id': ring_id,
                        'pattern_type': 'cycle',
                        'in_cycle': True,
                        'cycle_length': len(cycle)
                    }
            
            self.fraud_rings.append({
                'ring_id': ring_id,
                'member_accounts': cycle,
                'pattern_type': 'cycle',
                'risk_score': round(70 + len(cycle) * 5, 1)
            })
        
        # Process smurfing
        smurfing_ring_id = f"RING_{str(ring_counter).zfill(3)}"
        smurfing_accounts = []
        for s in smurfing:
            if s['account_id'] not in account_rings:
                account_rings[s['account_id']] = {
                    'ring_id': smurfing_ring_id,
                    'pattern_type': 'smurfing',
                    'smurfing': True,
                    'smurfing_type': s['pattern']
                }
                smurfing_accounts.append(s['account_id'])
        
        if smurfing_accounts:
            self.fraud_rings.append({
                'ring_id': smurfing_ring_id,
                'member_accounts': smurfing_accounts,
                'pattern_type': 'smurfing',
                'risk_score': 78.9
            })
            ring_counter += 1
        
        # Process layered shells
        for layer in layered:
            layer_ring_id = f"RING_{str(ring_counter).zfill(3)}"
            for acc in layer['path']:
                if acc not in account_rings:
                    account_rings[acc] = {
                        'ring_id': layer_ring_id,
                        'pattern_type': 'layered_shell',
                        'layered_shell': True
                    }
            
            self.fraud_rings.append({
                'ring_id': layer_ring_id,
                'member_accounts': layer['path'],
                'pattern_type': 'layered_shell',
                'risk_score': round(65 + layer['length'] * 5, 1)
            })
            ring_counter += 1
        
        # Calculate suspicion scores for all accounts
        all_accounts = set(self.df['sender_id']).union(set(self.df['receiver_id']))
        
        for account in all_accounts:
            # Get account transaction stats
            account_txs = self.df[
                (self.df['sender_id'] == account) | 
                (self.df['receiver_id'] == account)
            ]
            
            patterns = account_rings.get(account, {})
            patterns['transaction_count'] = len(account_txs)
            patterns['avg_amount'] = account_txs['amount'].mean() if len(account_txs) > 0 else 0
            
            score, detected_patterns = self.calculate_suspicion_score(account, patterns)
            
            if score > 30:  # Only flag suspicious accounts
                self.suspicious_accounts.append({
                    'account_id': account,
                    'suspicion_score': score,
                    'detected_patterns': detected_patterns,
                    'ring_id': patterns.get('ring_id', 'NONE')
                })
        
        # Sort by suspicion score descending
        self.suspicious_accounts.sort(key=lambda x: x['suspicion_score'], reverse=True)
        
        processing_time = time.time() - self.start_time
        
        return {
            'suspicious_accounts': self.suspicious_accounts,
            'fraud_rings': self.fraud_rings,
            'summary': {
                'total_accounts_analyzed': len(all_accounts),
                'suspicious_accounts_flagged': len(self.suspicious_accounts),
                'fraud_rings_detected': len(self.fraud_rings),
                'processing_time_seconds': round(processing_time, 2)
            }
        }

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy'}), 200

@app.route('/analyze', methods=['POST'])
def analyze_transactions():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': 'File must be CSV'}), 400
    
    try:
        # Read CSV
        df = pd.read_csv(file)
        
        # Validate required columns
        required_columns = ['transaction_id', 'sender_id', 'receiver_id', 'amount', 'timestamp']
        for col in required_columns:
            if col not in df.columns:
                return jsonify({'error': f'Missing required column: {col}'}), 400
        
        # Run fraud detection
        detector = FraudDetector(df)
        results = detector.detect()
        
        return jsonify(results), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/download/<filename>', methods=['GET'])
def download_report(filename):
    try:
        return send_file(f'reports/{filename}', as_attachment=True)
    except:
        return jsonify({'error': 'File not found'}), 404

if __name__ == '__main__':
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs('reports', exist_ok=True)
    app.run(debug=True, port=5000)
