from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from flask_socketio import SocketIO, emit, join_room, leave_room
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from flask_bcrypt import Bcrypt
import os
import uuid
from datetime import datetime, timedelta

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', os.urandom(24).hex())
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['REMEMBER_COOKIE_DURATION'] = timedelta(days=30)
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=30)

db = SQLAlchemy(app)
socketio = SocketIO(app, cors_allowed_origins="*")
login_manager = LoginManager(app)
login_manager.login_view = 'login'
bcrypt = Bcrypt(app)

# Models
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(20), default='user')
    xp = db.Column(db.Integer, default=0)
    level = db.Column(db.Integer, default=1)
    ban_until = db.Column(db.DateTime, nullable=True)
    ai_games = db.Column(db.Integer, default=0)
    local_games = db.Column(db.Integer, default=0)
    online_games = db.Column(db.Integer, default=0)
    wins = db.Column(db.Integer, default=0)
    losses = db.Column(db.Integer, default=0)

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

# Realtime Game State
active_games = {}
online_users = {}

@app.context_processor
def inject_now():
    return {'now': datetime.now()}

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')

        if not username or not password:
            flash('Kullanıcı adı ve şifre gereklidir', 'error')
            return render_template('login.html')

        user = User.query.filter_by(username=username).first()
        if user and bcrypt.check_password_hash(user.password, password):
            if user.ban_until:
                if user.ban_until > datetime.now():
                    remaining = user.ban_until - datetime.now()
                    if user.ban_until.year > 2100:
                        flash('Hesabınız kalıcı olarak yasaklanmıştır.', 'error')
                    else:
                        flash(f'Hesabınız geçici olarak yasaklanmıştır. Kalan süre: {str(remaining).split(".")[0]}', 'error')
                    return render_template('login.html')
                else:
                    user.ban_until = None
                    db.session.commit()

            remember = True if request.form.get('remember') else False
            login_user(user, remember=remember)
            if remember:
                session.permanent = True
            return redirect(url_for('index'))
        flash('Geçersiz kullanıcı adı veya şifre', 'error')
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')

        if not username or len(username) < 3:
            flash('Kullanıcı adı en az 3 karakter olmalıdır', 'error')
            return render_template('register.html')

        if len(username) > 20:
            flash('Kullanıcı adı en fazla 20 karakter olabilir', 'error')
            return render_template('register.html')

        if len(password) < 6:
            flash('Şifre en az 6 karakter olmalıdır', 'error')
            return render_template('register.html')

        hashed_pw = bcrypt.generate_password_hash(password).decode('utf-8')

        if User.query.filter_by(username=username).first():
            flash('Bu kullanıcı adı zaten alınmış', 'error')
        else:
            new_user = User(username=username, password=hashed_pw)
            db.session.add(new_user)
            db.session.commit()
            flash('Hesap başarıyla oluşturuldu! Giriş yapabilirsiniz.', 'success')
            return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

# Admin Routes
@app.route('/admin')
@login_required
def admin_panel():
    if current_user.role != 'admin':
        return "Yetkiniz yok!", 403
    users = User.query.all()
    return render_template('admin.html', users=users)

@app.route('/admin/delete_user/<int:user_id>', methods=['POST'])
@login_required
def delete_user(user_id):
    if current_user.role != 'admin':
        return "Yetkiniz yok!", 403

    user = db.session.get(User, user_id)
    if not user:
        return "Kullanıcı bulunamadı!", 404

    if user.username == 'Admin' or user.role == 'admin':
        if current_user.username != 'Admin' or user.username == 'Admin':
             return "Bu işlem için yetkiniz yok!", 403

    db.session.delete(user)
    db.session.commit()
    return redirect(url_for('admin_panel'))

@app.route('/admin/change_role/<int:user_id>/<string:new_role>', methods=['POST'])
@login_required
def change_role(user_id, new_role):
    if current_user.role != 'admin':
        return "Yetkiniz yok!", 403

    user = db.session.get(User, user_id)
    if not user:
        return "Kullanıcı bulunamadı!", 404

    if user.username == 'Admin' or (user.role == 'admin' and current_user.username != 'Admin'):
        return "Bu işlem için yetkiniz yok!", 403

    user.role = new_role
    if new_role == 'admin':
        user.level = 100
    else:
        user.level = 1

    db.session.commit()
    return redirect(url_for('admin_panel'))

@app.route('/admin/ban_user/<int:user_id>/<string:duration>', methods=['POST'])
@login_required
def ban_user(user_id, duration):
    if current_user.role != 'admin':
        return "Yetkiniz yok!", 403

    user = db.session.get(User, user_id)
    if not user:
        return "Kullanıcı bulunamadı!", 404

    if user.username == 'Admin' or (user.role == 'admin' and current_user.username != 'Admin'):
        return "Bu işlem için yetkiniz yok!", 403

    now = datetime.now()
    durations = {
        '30m': timedelta(minutes=30),
        '1h': timedelta(hours=1),
        '1d': timedelta(days=1),
        '1w': timedelta(weeks=1),
        '1m': timedelta(days=30),
        '1y': timedelta(days=365),
        'perm': timedelta(days=36500),
    }

    if duration == 'unban':
        user.ban_until = None
    elif duration in durations:
        user.ban_until = now + durations[duration]

    db.session.commit()
    return redirect(url_for('admin_panel'))

@app.route('/admin/update_user_level/<int:user_id>', methods=['POST'])
@login_required
def update_user_level(user_id):
    if current_user.role != 'admin':
        return "Yetkiniz yok!", 403
    
    user = db.session.get(User, user_id)
    if not user:
        return "Kullanıcı bulunamadı!", 404
    
    if user.username == 'Admin' and current_user.username != 'Admin':
        return "Bu işlem için yetkiniz yok!", 403

    new_level = int(request.form.get('level', 1))
    
    # Seviyeye göre gereken XP'yi ver (alt limit)
    def get_needed_xp(lvl):
        # Formül: 2 win = 1 Rol atlama (7 Seviye) başlangıçta. 
        # Sonra zorluk kademeli artar (3, 4, 6... maç)
        return int(200 * ((lvl / 7) ** 1.65))
    
    user.level = new_level
    user.xp = get_needed_xp(new_level)
    
    db.session.commit()
    flash(f'{user.username} seviyesi {new_level} olarak güncellendi.', 'success')
    return redirect(url_for('admin_panel'))

# SocketIO Events
@socketio.on('connect')
def on_connect():
    if current_user.is_authenticated:
        online_users[request.sid] = current_user.username
        emit_online_users()

@socketio.on('disconnect')
def on_disconnect():
    if request.sid in online_users:
        username = online_users[request.sid]
        for gid, players in list(active_games.items()):
            if request.sid == players.get('white') or request.sid == players.get('black'):
                emit('opponent_left', {'user': username, 'reason': 'bağlantısı kesildi'}, room=gid)
                if gid in active_games: del active_games[gid]

        del online_users[request.sid]
        emit_online_users()

def emit_online_users():
    users = list(set(online_users.values()))
    socketio.emit('update_user_list', users)

@socketio.on('challenge_user')
def on_challenge(data):
    target_username = data.get('target')
    target_sid = next((sid for sid, name in online_users.items() if name == target_username), None)
    if target_sid:
        emit('game_challenge', {
            'from': current_user.username,
            'time_limit': data.get('time_limit', 10)
        }, room=target_sid)

@socketio.on('accept_challenge')
def on_accept(data):
    opponent_username = data.get('opponent')
    time_limit = data.get('time_limit', 10)
    game_id = str(uuid.uuid4())
    opponent_sid = next((sid for sid, name in online_users.items() if name == opponent_username), None)

    if opponent_sid:
        active_games[game_id] = {'white': opponent_sid, 'black': request.sid}
        join_room(game_id, sid=opponent_sid)
        join_room(game_id, sid=request.sid)
        emit('game_start', {'game_id': game_id, 'color': 'w', 'time_limit': time_limit}, room=opponent_sid)
        emit('game_start', {'game_id': game_id, 'color': 'b', 'time_limit': time_limit}, room=request.sid)

@socketio.on('leave_game')
def on_leave(data):
    game_id = data.get('game_id')
    if game_id:
        emit('opponent_left', {'user': current_user.username, 'reason': 'maçı bıraktı'}, room=game_id, include_self=False)
        if game_id in active_games:
            del active_games[game_id]
        leave_room(game_id)

@socketio.on('send_chat')
def on_chat(data):
    game_id = data.get('game_id')
    message = data.get('message')
    if game_id and message:
        emit('receive_chat', {
            'user': current_user.username,
            'message': message
        }, room=game_id)

@socketio.on('join_game')
def on_join(data):
    game_id = data.get('game_id')
    join_room(game_id)
    emit('status', {'msg': f'{current_user.username} odaya katıldı.'}, room=game_id)

@socketio.on('request_user_list')
def on_request_list():
    emit_online_users()

@app.route('/update_xp', methods=['POST'])
@login_required
def update_xp():
    data = request.json
    xp_change = data.get('gain', 0)
    game_mode = data.get('mode')
    result = data.get('result')

    # Admin ise XP değişimini iptal et (0 yap)
    if current_user.role == 'admin':
        xp_change = 0

    # XP Değişimi (Admin için 0 eklenecek, diğerleri için normal)
    current_user.xp = max(0, current_user.xp + xp_change)

    # İstatistik Güncelleme (Herkes için çalışır)
    if game_mode == 'ai': current_user.ai_games += 1
    elif game_mode == 'local': current_user.local_games += 1
    elif game_mode == 'online': current_user.online_games += 1

    if result == 'win': current_user.wins += 1
    elif result == 'loss': current_user.losses += 1

    def get_needed_xp(lvl):
        return int(200 * ((lvl / 7) ** 1.65))

    needed_xp = get_needed_xp(current_user.level)

    # Seviye Atlama (Admin değilse ve gerekliyse çalışır)
    leveled_up = False
    if current_user.role != 'admin':
        while current_user.xp >= needed_xp and current_user.level < 50:
            current_user.level += 1
            needed_xp = get_needed_xp(current_user.level)
            leveled_up = True

    db.session.commit()
    return jsonify({
        'success': True,
        'xp': current_user.xp,
        'level': current_user.level,
        'leveled_up': leveled_up,
        'needed_xp': needed_xp
    })

@app.route('/get_user_stats')
@login_required
def get_user_stats():
    return jsonify({
        'xp': current_user.xp,
        'level': current_user.level,
        'ai_games': current_user.ai_games,
        'local_games': current_user.local_games,
        'online_games': current_user.online_games,
        'wins': current_user.wins,
        'losses': current_user.losses,
        'username': current_user.username
    })

@socketio.on('move')
def on_move(data):
    game_id = data.get('game_id')
    move = data.get('move')
    emit('opponent_move', move, room=game_id, include_self=False)

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        admin_pw = os.environ.get('ADMIN_PASSWORD', 'Admin556061')
        admin = User.query.filter_by(username='Admin').first()
        if not admin:
            admin = User(
                username='Admin',
                password=bcrypt.generate_password_hash(admin_pw).decode('utf-8'),
                role='admin',
                level=100
            )
            db.session.add(admin)
        else:
            admin.level = 100
        db.session.commit()
    debug_mode = os.environ.get('DEBUG', 'False').lower() == 'true'
    socketio.run(app, host='0.0.0.0', port=5000, debug=debug_mode)
