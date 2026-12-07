import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { 
  Search, 
  Heart, 
  ShoppingCart, 
  ShieldCheck, 
  Truck,
  TrendingUp, 
  X, 
  Maximize2,
  Instagram,
  MessageCircle,
  ChevronUp,
  Send,
  Bot,
  User,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Save,
  Sparkles,
  Menu,
  Gift,
  Check,
  ChevronRight,
  Award
} from 'lucide-react';

import { db, firebaseConfigured, auth, loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword, logout, updateUserProfile, onAuthStateChanged } from './firebase';
import { collection, query, orderBy, onSnapshot, addDoc, setDoc, deleteDoc, doc, serverTimestamp, getDoc, updateDoc } from 'firebase/firestore';
import AboutUs from './AboutUs';
import Navbar from './store/Navbar';
import Hero from './store/Hero';
import Catalog from './store/Catalog';
import PromoStrip from './store/PromoStrip';
import ProductSheet from './store/ProductSheet';
import Footer from './store/Footer';
import IntroSplash from './store/IntroSplash';
import AdminInventory from './store/AdminInventory';
import { isAdminEmail } from './adminConfig';
import { priceOf } from './store/shared';
import { uploadHeroImage, storageErrorMessage } from './imageUpload';

// Local size-guide assets
import Tabladetallas from './assets/Tallas/Tabladetallas.jpeg';
import Comomedir from './assets/Tallas/Comomedir.jpeg';

// --- DATOS INICIALES ---
const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "Air Jordan 1 Retro",
    brand: "Jordan",
    gender: "Hombre",
    price: 850000,
    vibe: "Retro",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=800",
    sizes: [38, 39, 40, 41, 42],
    popularity: [40, 50, 60, 45, 70, 90]
  },
  {
    id: 2,
    name: "Nike Dunk Low",
    brand: "Nike",
    gender: "Dama",
    price: 620000,
    vibe: "Streetwear",
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?q=80&w=800",
    sizes: [37, 38, 39, 40],
    popularity: [30, 40, 35, 60, 80, 85]
  },
  {
    id: 3,
    name: "Yeezy Boost 350",
    brand: "Adidas",
    gender: "Unisex",
    price: 1200000,
    vibe: "Limited",
    image: "https://images.unsplash.com/photo-1512374382149-433a4279743a?q=80&w=800",
    sizes: [40, 41, 42, 43, 44],
    popularity: [80, 85, 90, 95, 98, 100]
  },
  {
    id: 4,
    name: "Nike Air Max Uptempo",
    brand: "Nike",
    gender: "Hombre",
    price: 650000,
    promoPrice: 480000,
    promoUntil: "2026-01-20T23:59:59",
    vibe: "Limited",
    isPromo: true,
    image: "https://images.unsplash.com/photo-1549989473-8e6a3b8f1d60?q=80&w=800",
    sizes: [39, 40, 41, 42],
    popularity: [60, 70, 80, 90, 95, 99]
  }
];



// --- CONFIGURACIÓN ---

// Número de WhatsApp para consultas (código de país + número, sin '+', ej: '573004371955')
const WHATSAPP_NUMBER = '573004371955';

const BRANDS = ['Todas', 'Nike', 'Adidas', 'Jordan', 'New Balance', 'On Cloud', 'Asics', 'Puma', 'Reebok', 'Vans', 'Converse', 'Under Armour', 'Skechers', 'Louis Vuitton', 'Dolce & Gabbana', 'Amiri', 'Hugo boss', 'La coste ', 'Le coq sportif', 'Fila', 'OFF WHITE'];
const STYLES = ['Todos', 'Streetwear', 'Retro', 'Limited', 'Deportivo', 'Casual', 'Para Salir'];
const GENDERS = ['Todos', 'Hombre', 'Dama', 'Unisex', 'Niños'];
const EURO_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];

// Foto de portada liviana para listas (miniatura de Storage si existe)
const coverOf = (p) => p?.thumb || (Array.isArray(p?.image) ? p.image[0] : p?.image);

// --- CONTENIDO Y TEXTOS POR DEFECTO (CMS) ---
const DEFAULT_TEXTOS = {
  dropText: 'Drop 2026 / Selección Auténtica',
  titleMain: 'SNEAKERS\nQUE HABLAN\nPOR TI.',
  subtitle: 'Curaduría premium de calzado Triple A. Tu estilo no tiene límites, nuestra calidad tampoco.',
  welcomeMessage: 'Bienvenido a Verzing — selección curada para auténticos coleccionistas.',
  aboutMission: 'Nuestra misión es ofrecer calzado de la más alta calidad, cuidadosamente seleccionado para clientes que valoran autenticidad y estilo.',
  aboutVision: 'Ser la referencia regional en calzado premium, impulsando comunidad y cultura urbana a través de colecciones exclusivas.',
  shippingMethods: 'Envíos 24-72h con tracking. Opciones estándar y exprés disponibles.',
  paymentMethods: 'Aceptamos tarjetas, PSE, transferencias y pagos en cuotas.',
  designImage: ''
};

// --- UTIL: COMPRESIÓN DE IMÁGENES (máx 1MB) ---
async function compressImageFile(file, maxMB = 1) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          let quality = 0.9;
          let attempt = 0;
          const maxAttempts = 10;
          const tryCompress = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            const jpeg = canvas.toDataURL('image/jpeg', quality);
            const approxMB = ((jpeg.length - 26) * 3) / 4 / (1024 * 1024);
            if (approxMB <= maxMB || quality < 0.3 || attempt >= maxAttempts) {
              resolve(jpeg);
            } else {
              quality -= 0.1;
              attempt += 1;
              tryCompress();
            }
          };
          tryCompress();
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// --- COMPONENTES ---

const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setMode('login');
      setUsername('');
      setPassword('');
      setConfirm('');
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setError('');
      setSuccess('');
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validateEmail = (e) => /\S+@\S+\.\S+/.test(e);
  const validatePhone = (p) => /^\+?\d{7,15}$/.test(p);

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await loginWithGoogle();
      const user = result.user;
      
      // Extraer datos del usuario de Google
      const displayName = user.displayName || 'Usuario';
      const nameParts = displayName.split(' ');
      const googleFirstName = nameParts[0] || '';
      const googleLastName = nameParts.slice(1).join(' ') || '';
      
      const userData = {
        username: user.uid,
        uid: user.uid,
        email: user.email,
        firstName: googleFirstName,
        lastName: googleLastName,
        phone: user.phoneNumber || '',
        role: 'user',
        isGoogleUser: true
      };
      
      onLogin(userData);
      
      // Mostrar bienvenida para nuevos usuarios de Google
      if (result._tokenResponse?.isNewUser) {
        alert(`¡Bienvenido/a ${googleFirstName}! 🎉\n\nTu cuenta ha sido creada con Google.\n\n🎁 Completa la encuesta en "Mi Perfil" para obtener un cupón de 15% OFF en tu primera compra.`);
      }
      
      onClose();
    } catch (err) {
      console.error('Google sign-in error:', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Inicio de sesión cancelado');
      } else if (err.code === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana emergente. Permite ventanas emergentes e intenta de nuevo.');
      } else {
        setError(err.message || 'Error al iniciar con Google');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico');
      setLoading(false);
      return;
    }
    
    if (!validateEmail(email.trim())) {
      setError('Correo electrónico no válido');
      setLoading(false);
      return;
    }
    
    try {
      await resetPassword(email.trim());
      setSuccess('📧 Se ha enviado un enlace de recuperación a tu correo electrónico. Revisa tu bandeja de entrada (y spam).');
      setEmail('');
    } catch (err) {
      console.error('Reset password error:', err);
      if (err.code === 'auth/user-not-found') {
        setError('No existe una cuenta con este correo');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos. Espera unos minutos.');
      } else {
        setError(err.message || 'Error al enviar correo de recuperación');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    try {
      if (mode === 'login') {
        if (!email.trim() || !password) {
          setError('Completa correo y contraseña');
          setLoading(false);
          return;
        }
        
        if (!validateEmail(email.trim())) {
          setError('Correo electrónico no válido');
          setLoading(false);
          return;
        }
        
        const userCredential = await loginWithEmail(email.trim(), password);
        const user = userCredential.user;
        
        // Obtener displayName del usuario
        const displayName = user.displayName || '';
        const nameParts = displayName.split(' ');
        
        const userData = {
          username: user.uid,
          uid: user.uid,
          email: user.email,
          firstName: nameParts[0] || '',
          lastName: nameParts.slice(1).join(' ') || '',
          role: 'user'
        };
        
        onLogin(userData);
        onClose();
        
      } else if (mode === 'register') {
        // Validar todos los campos
        if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim() || !password) {
          setError('Completa todos los campos');
          setLoading(false);
          return;
        }
        if (!validateEmail(email.trim())) {
          setError('Correo no válido');
          setLoading(false);
          return;
        }
        if (!validatePhone(phone.trim())) {
          setError('Teléfono no válido (solo dígitos, puede incluir +, 7-15 caracteres)');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setError('La contraseña debe tener al menos 6 caracteres');
          setLoading(false);
          return;
        }
        if (password !== confirm) {
          setError('Las contraseñas no coinciden');
          setLoading(false);
          return;
        }
        
        // Crear usuario en Firebase Auth
        const userCredential = await registerWithEmail(email.trim(), password);
        const user = userCredential.user;
        
        // Actualizar el perfil con nombre y apellido
        await updateUserProfile(user, {
          displayName: `${firstName.trim()} ${lastName.trim()}`
        });
        
        const userData = {
          username: user.uid,
          uid: user.uid,
          email: user.email,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          role: 'user'
        };
        
        // Mostrar aviso de registro exitoso
        alert(`¡Bienvenido/a ${firstName.trim()}! 🎉\n\nTu cuenta ha sido creada exitosamente.\n\n🎁 Completa la encuesta en "Mi Perfil" para obtener un cupón de 15% OFF en tu primera compra.`);
        onLogin(userData);
        onClose();
      }
    } catch (err) {
      console.error('Auth error:', err);
      // Mapear errores de Firebase a mensajes en español
      if (err.code === 'auth/email-already-in-use') {
        setError('Este correo ya está registrado');
      } else if (err.code === 'auth/invalid-email') {
        setError('Correo electrónico no válido');
      } else if (err.code === 'auth/weak-password') {
        setError('La contraseña es muy débil (mínimo 6 caracteres)');
      } else if (err.code === 'auth/user-not-found') {
        setError('No existe una cuenta con este correo');
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Credenciales incorrectas');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos fallidos. Espera unos minutos.');
      } else {
        setError(err?.message || 'Error de autenticación');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in-95 duration-300 overflow-auto max-h-[90vh]">
        <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-neutral-100 rounded-full transition-colors">
          <X size={20} />
        </button>
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-600">
            <User size={28} />
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tighter">
            {mode === 'login' ? 'Acceso' : mode === 'register' ? 'Registro' : 'Recuperar Contraseña'}
          </h2>
          <p className="text-sm text-neutral-400 mt-1 font-medium">
            {mode === 'login' ? 'Ingresa con tu correo' : mode === 'register' ? 'Crea una cuenta segura' : 'Te enviaremos un enlace'}
          </p>
        </div>
        
        {/* Modo: Olvidé mi contraseña */}
        {mode === 'forgot' ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); setSuccess(''); }}
              className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
              placeholder="Correo electrónico"
              autoFocus
            />
            
            {error && <p className="text-rose-500 text-xs text-center font-bold uppercase">{error}</p>}
            {success && <p className="text-emerald-600 text-xs text-center font-medium">{success}</p>}
            
            <button type="submit" disabled={loading} className="w-full bg-black text-white py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-amber-600 transition-all disabled:opacity-50">
              {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
            </button>
            
            <div className="text-center text-xs text-neutral-500 mt-2">
              <button type="button" onClick={() => { setMode('login'); setError(''); setSuccess(''); }} className="underline">
                Volver al inicio de sesión
              </button>
            </div>
          </form>
        ) : (
          /* Modo: Login o Registro */
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => { setFirstName(e.target.value); setError(''); }}
                  className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
                  placeholder="Nombre"
                />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => { setLastName(e.target.value); setError(''); }}
                  className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
                  placeholder="Apellido"
                />
              </div>
            )}

            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(''); }}
              className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
              placeholder="Correo electrónico"
              autoFocus
            />

            {mode === 'register' && (
              <input
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(''); }}
                className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
                placeholder="Teléfono (ej +573xx...)"
              />
            )}

            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
              placeholder="Contraseña"
            />

            {mode === 'register' && (
              <input
                type="password"
                value={confirm}
                onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
                placeholder="Confirmar contraseña"
              />
            )}

            {error && <p className="text-rose-500 text-xs text-center font-bold uppercase">{error}</p>}

            <button type="submit" disabled={loading} className="w-full bg-black text-white py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-amber-600 transition-all disabled:opacity-50">
              {loading ? 'Procesando...' : (mode === 'login' ? 'Iniciar sesión' : 'Registrarme')}
            </button>
            
            {mode === 'login' && (
              <button 
                type="button" 
                onClick={() => { setMode('forgot'); setError(''); setSuccess(''); }}
                className="w-full text-xs text-amber-600 hover:text-amber-700 font-medium transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </button>
            )}
            
            {/* Separador */}
            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-neutral-200"></div>
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider">o continúa con</span>
              <div className="flex-1 h-px bg-neutral-200"></div>
            </div>
            
            {/* Botón de Google */}
            <button 
              type="button" 
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white border-2 border-neutral-200 py-3 rounded-2xl text-sm font-semibold hover:bg-neutral-50 hover:border-neutral-300 transition-all disabled:opacity-50"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continuar con Google
            </button>

            <div className="text-center text-xs text-neutral-500 mt-2">
              {mode === 'login' ? (
                <button type="button" onClick={() => { setMode('register'); setError(''); }} className="underline">¿No tienes cuenta? Regístrate</button>
              ) : (
                <button type="button" onClick={() => { setMode('login'); setError(''); }} className="underline">¿Ya tienes cuenta? Ingresa</button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// --- PREGUNTAS DE LA ENCUESTA ---
const SURVEY_QUESTIONS = [
  {
    id: 1,
    question: "¿Cuál es tu rango de edad?",
    options: ["18-24 años", "25-34 años", "35-44 años", "45+ años"]
  },
  {
    id: 2,
    question: "¿Cuál es tu género?",
    options: ["Hombre", "Mujer", "Prefiero no decir", "Otro"]
  },
  {
    id: 3,
    question: "¿En qué ciudad vives?",
    options: ["Bogotá", "Medellín", "Cali", "Barranquilla", "Otra ciudad"]
  },
  {
    id: 4,
    question: "¿Qué estilo de sneakers prefieres?",
    options: ["Streetwear/Urban", "Retro/Vintage", "Deportivo", "Casual/Elegante", "Limited Edition"]
  },
  {
    id: 5,
    question: "¿Cuál es tu marca favorita?",
    options: ["Nike", "Adidas", "Jordan", "New Balance", "Otra"]
  },
  {
    id: 6,
    question: "¿Con qué frecuencia compras sneakers?",
    options: ["Cada mes", "Cada 3 meses", "Cada 6 meses", "Una vez al año", "Ocasionalmente"]
  },
  {
    id: 7,
    question: "¿Cuánto sueles invertir en un par de sneakers?",
    options: ["Menos de $300.000", "$300.000 - $500.000", "$500.000 - $800.000", "Más de $800.000"]
  },
  {
    id: 8,
    question: "¿Qué es lo más importante al comprar sneakers?",
    options: ["Diseño/Estética", "Comodidad", "Exclusividad", "Precio", "Marca"]
  },
  {
    id: 9,
    question: "¿Cómo conociste Verzing?",
    options: ["Instagram", "TikTok", "Recomendación", "Google", "Otro"]
  },
  {
    id: 10,
    question: "¿Qué tipo de contenido te gustaría ver?",
    options: ["Lanzamientos exclusivos", "Outfits/Combinaciones", "Historia de sneakers", "Ofertas y promos"]
  },
  {
    id: 11,
    question: "¿Prefieres comprar online o en tienda física?",
    options: ["100% Online", "Mayormente online", "Mitad y mitad", "Prefiero tienda física"]
  },
  {
    id: 12,
    question: "¿Te gustaría recibir notificaciones de drops exclusivos?",
    options: ["Sí, por WhatsApp", "Sí, por Email", "Sí, ambos", "No, gracias"]
  }
];

// --- COMPONENTE DE ENCUESTA ---
const SurveyModal = ({ isOpen, onClose, onComplete, userProfile }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentQuestion(0);
      setAnswers({});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const question = SURVEY_QUESTIONS[currentQuestion];
  const progress = ((currentQuestion + 1) / SURVEY_QUESTIONS.length) * 100;

  const handleAnswer = (answer) => {
    setAnswers(prev => ({ ...prev, [question.id]: answer }));
    
    if (currentQuestion < SURVEY_QUESTIONS.length - 1) {
      setTimeout(() => setCurrentQuestion(prev => prev + 1), 300);
    }
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < SURVEY_QUESTIONS.length) {
      alert('Por favor responde todas las preguntas');
      return;
    }
    
    setIsSubmitting(true);
    await onComplete(answers);
    setIsSubmitting(false);
    onClose();
  };

  const isLastQuestion = currentQuestion === SURVEY_QUESTIONS.length - 1;
  const canSubmit = Object.keys(answers).length === SURVEY_QUESTIONS.length;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header con progreso */}
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                <Gift size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight">¡Obtén 15% OFF!</h2>
                <p className="text-white/80 text-xs">Completa la encuesta</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>
          
          {/* Barra de progreso */}
          <div className="w-full bg-white/30 rounded-full h-2">
            <div 
              className="bg-white h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-white/80 text-[10px] mt-2 uppercase tracking-widest">
            Pregunta {currentQuestion + 1} de {SURVEY_QUESTIONS.length}
          </p>
        </div>

        {/* Contenido de la pregunta */}
        <div className="p-6">
          <h3 className="text-xl font-black mb-6 text-center">{question.question}</h3>
          
          <div className="space-y-3">
            {question.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(option)}
                className={`w-full p-4 rounded-2xl text-sm font-bold transition-all border-2 flex items-center justify-between ${
                  answers[question.id] === option
                    ? 'bg-amber-50 border-amber-500 text-amber-700'
                    : 'bg-neutral-50 border-transparent hover:border-neutral-200'
                }`}
              >
                <span>{option}</span>
                {answers[question.id] === option && <Check size={18} className="text-amber-600" />}
              </button>
            ))}
          </div>

          {/* Navegación */}
          <div className="flex items-center justify-between mt-8">
            <button
              onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
              disabled={currentQuestion === 0}
              className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
                currentQuestion === 0 
                  ? 'text-neutral-300 cursor-not-allowed' 
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              Anterior
            </button>

            {isLastQuestion && canSubmit ? (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="bg-amber-600 text-white px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-700 transition-all flex items-center gap-2"
              >
                {isSubmitting ? 'Procesando...' : (
                  <>
                    <Gift size={16} />
                    Obtener Cupón
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestion(prev => Math.min(SURVEY_QUESTIONS.length - 1, prev + 1))}
                disabled={!answers[question.id]}
                className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${
                  answers[question.id]
                    ? 'bg-black text-white hover:bg-amber-600'
                    : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                }`}
              >
                Siguiente <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTE DE PERFIL DE USUARIO ---
const UserProfileModal = ({ isOpen, onClose, userProfile, onUpdateProfile, onOpenSurvey }) => {
  const [displayName, setDisplayName] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (isOpen && userProfile) {
      setDisplayName(userProfile.displayName || '');
      setInstagramHandle(userProfile.instagram || '');
      setSaveSuccess(false);
    }
  }, [isOpen, userProfile]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    await onUpdateProfile({
      displayName: displayName.trim(),
      instagram: instagramHandle.trim().replace('@', '')
    });
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="bg-black p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                <User size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black uppercase tracking-tight">Mi Perfil</h2>
                <p className="text-white/60 text-xs">Personaliza tu experiencia</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Estado del cupón */}
          <div className={`p-4 rounded-2xl border-2 ${
            userProfile?.hasCoupon 
              ? 'bg-green-50 border-green-200' 
              : userProfile?.surveyCompletedAt
                ? 'bg-neutral-50 border-neutral-200'
                : 'bg-amber-50 border-amber-200'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  userProfile?.hasCoupon 
                    ? 'bg-green-500' 
                    : userProfile?.surveyCompletedAt
                      ? 'bg-neutral-400'
                      : 'bg-amber-500'
                } text-white`}>
                  {userProfile?.hasCoupon ? <Award size={20} /> : userProfile?.surveyCompletedAt ? <Check size={20} /> : <Gift size={20} />}
                </div>
                <div>
                  <p className={`text-sm font-black uppercase ${
                    userProfile?.hasCoupon 
                      ? 'text-green-700' 
                      : userProfile?.surveyCompletedAt
                        ? 'text-neutral-600'
                        : 'text-amber-700'
                  }`}>
                    {userProfile?.hasCoupon 
                      ? '¡Tienes 15% OFF!' 
                      : userProfile?.surveyCompletedAt
                        ? 'Encuesta realizada'
                        : 'Cupón Disponible'}
                  </p>
                  <p className={`text-xs ${
                    userProfile?.hasCoupon 
                      ? 'text-green-600' 
                      : userProfile?.surveyCompletedAt
                        ? 'text-neutral-500'
                        : 'text-amber-600'
                  }`}>
                    {userProfile?.hasCoupon 
                      ? 'Aplica en tu próxima compra por WhatsApp' 
                      : userProfile?.surveyCompletedAt
                        ? userProfile?.couponUsedAt 
                          ? 'Cupón ya utilizado' 
                          : 'Gracias por completar la encuesta'
                        : 'Completa la encuesta para obtenerlo'}
                  </p>
                </div>
              </div>
              {!userProfile?.hasCoupon && !userProfile?.surveyCompletedAt && (
                <button
                  onClick={onOpenSurvey}
                  className="bg-amber-600 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-amber-700 transition-all"
                >
                  Obtener
                </button>
              )}
            </div>
          </div>

          {/* Campos editables */}
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">
                Nombre para mostrar
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Tu nombre"
                className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
              />
            </div>

            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-2 block">
                Instagram
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400">@</span>
                <input
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value.replace('@', ''))}
                  placeholder="tu_usuario"
                  className="w-full bg-neutral-50 border-2 border-neutral-100 rounded-2xl pl-8 pr-4 py-3 text-sm focus:outline-none focus:border-amber-600 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Botón guardar */}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${
              saveSuccess 
                ? 'bg-green-500 text-white' 
                : 'bg-black text-white hover:bg-amber-600'
            }`}
          >
            {isSaving ? 'Guardando...' : saveSuccess ? (
              <>
                <Check size={16} /> ¡Guardado!
              </>
            ) : (
              <>
                <Save size={16} /> Guardar Cambios
              </>
            )}
          </button>

          {/* Info adicional */}
          {userProfile?.couponUsedAt && (
            <p className="text-center text-xs text-neutral-400">
              Cupón usado el {new Date(userProfile.couponUsedAt).toLocaleDateString('es-CO')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminPanel = ({ products, onNotify, createProduct, updateProduct, deleteProduct, usingFirestore, cmsTextos, setCmsTextos, heroImage, setHeroImage, handleUpdateHero, announcementConfig, setAnnouncementConfig }) => {
  const [adminTab, setAdminTab] = useState('inventario'); // 'inventario' | 'diseno'
  const [designData, setDesignData] = useState(() => cmsTextos || DEFAULT_TEXTOS);
  const [heroImagePreview, setHeroImagePreview] = useState(heroImage || '');
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [announcementData, setAnnouncementData] = useState(announcementConfig || {});

    // Sync designData when cmsTextos changes
    useEffect(() => {
      setDesignData(cmsTextos || DEFAULT_TEXTOS);
    }, [cmsTextos]);

    // Maneja imagen de diseño con compresión
    const handleDesignImageUpload = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file, 1);
        setDesignData(prev => ({ ...prev, designImage: dataUrl }));
      } catch (err) {
        console.error('Error compressing design image:', err);
      }
    };

    // Guardar configuración de diseño en Firestore
    const handleSaveDesign = async () => {
      try {
        if (usingFirestore) {
          await setDoc(doc(db, 'configuracion', 'textos_web'), designData, { merge: true });
          onNotify && onNotify('✅ Configuración de diseño guardada en Firestore');
        } else {
          localStorage.setItem('verzing_textos', JSON.stringify(designData));
          onNotify && onNotify('✅ Configuración guardada localmente');
        }
        setCmsTextos && setCmsTextos(designData);
      } catch (err) {
        console.error('Error saving design config:', err);
        onNotify && onNotify('❌ Error al guardar configuración');
      }
    };

    // Guardar configuración de barra de anuncios
    const handleSaveAnnouncement = async () => {
      try {
        if (usingFirestore) {
          await setDoc(doc(db, 'configuracion', 'announcement_bar'), announcementData, { merge: true });
          onNotify && onNotify('✅ Barra de anuncios actualizada');
        }
        setAnnouncementConfig && setAnnouncementConfig(announcementData);
      } catch (err) {
        console.error('Error saving announcement config:', err);
        onNotify && onNotify('❌ Error al guardar barra de anuncios');
      }
    };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 mb-20 animate-in fade-in slide-in-from-top-4">
      <div className="bg-white border-2 border-neutral-100 rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-6 md:p-10">
        {/* Tabs de navegación del Admin */}
        <div className="flex gap-2 mb-6 sm:mb-8 overflow-x-auto no-scrollbar -mx-1 px-1">
          <button
            onClick={() => setAdminTab('inventario')}
            className={`flex-shrink-0 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${adminTab === 'inventario' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
          >
            📦 Inventario
          </button>
          <button
            onClick={() => setAdminTab('diseno')}
            className={`flex-shrink-0 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${adminTab === 'diseno' ? 'bg-amber-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
          >
            🎨 Diseño Web
          </button>
        </div>

        {/* TAB: Diseño Web */}
        {adminTab === 'diseno' && (
          <div className="animate-in fade-in slide-in-from-bottom-4">
            <div className="mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tighter">Configuración de Diseño</h2>
              <p className="text-[10px] sm:text-xs text-neutral-400 mt-1">Edita los textos del Hero, barra de anuncios y la sección Sobre Nosotros</p>
            </div>

            {/* BARRA DE ANUNCIOS - NUEVA SECCIÓN */}
            <div className="mb-6 sm:mb-8 p-4 sm:p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border-2 border-purple-100">
              <label className="text-[10px] sm:text-xs font-black uppercase text-purple-700 mb-3 block flex items-center gap-2">
                📢 Barra de Anuncios Superior
              </label>
              <p className="text-[10px] text-neutral-500 mb-4">Esta barra aparece en la parte superior de la página. Ideal para promociones y mensajes importantes.</p>
              
              <div className="space-y-4">
                {/* Habilitar/Deshabilitar */}
                <div className="flex items-center gap-3">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={announcementData.enabled !== false}
                      onChange={(e) => setAnnouncementData(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                  <span className="text-xs font-bold text-neutral-600">
                    {announcementData.enabled !== false ? 'Barra visible' : 'Barra oculta'}
                  </span>
                </div>

                {/* Texto del anuncio */}
                <div>
                  <label className="text-[9px] font-black uppercase text-neutral-400 mb-1.5 block">Mensaje del anuncio</label>
                  <textarea
                    value={announcementData.text || ''}
                    onChange={(e) => setAnnouncementData(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="🎁 15% OFF en tu primera compra..."
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-purple-500 outline-none text-sm resize-none"
                    rows={2}
                  />
                </div>

                {/* Colores */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-black uppercase text-neutral-400 mb-1.5 block">Color de fondo</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={announcementData.bgColor || '#d97706'}
                        onChange={(e) => setAnnouncementData(prev => ({ ...prev, bgColor: e.target.value }))}
                        className="w-10 h-10 rounded-lg border-2 border-neutral-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={announcementData.bgColor || '#d97706'}
                        onChange={(e) => setAnnouncementData(prev => ({ ...prev, bgColor: e.target.value }))}
                        className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-mono"
                        placeholder="#d97706"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[9px] font-black uppercase text-neutral-400 mb-1.5 block">Color del texto</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={announcementData.textColor || '#ffffff'}
                        onChange={(e) => setAnnouncementData(prev => ({ ...prev, textColor: e.target.value }))}
                        className="w-10 h-10 rounded-lg border-2 border-neutral-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={announcementData.textColor || '#ffffff'}
                        onChange={(e) => setAnnouncementData(prev => ({ ...prev, textColor: e.target.value }))}
                        className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 text-xs font-mono"
                        placeholder="#ffffff"
                      />
                    </div>
                  </div>
                </div>

                {/* Vista previa */}
                <div>
                  <label className="text-[9px] font-black uppercase text-neutral-400 mb-1.5 block">Vista previa</label>
                  <div 
                    className="py-2 px-4 rounded-lg text-center text-xs font-semibold overflow-hidden"
                    style={{ 
                      backgroundColor: announcementData.bgColor || '#d97706',
                      color: announcementData.textColor || '#ffffff'
                    }}
                  >
                    {announcementData.text || 'Tu mensaje aparecerá aquí...'}
                  </div>
                </div>

                {/* Botón guardar */}
                <button
                  onClick={handleSaveAnnouncement}
                  className="w-full bg-purple-600 text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-purple-700 transition-all"
                >
                  💾 Guardar Barra de Anuncios
                </button>
              </div>
            </div>

            {/* IMAGEN DEL HERO - AL INICIO */}
            <div className="mb-6 sm:mb-8 p-4 sm:p-6 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-100">
              <label className="text-[10px] sm:text-xs font-black uppercase text-amber-700 mb-3 block flex items-center gap-2">
                🖼️ Imagen del Hero Principal
              </label>
              <p className="text-[10px] text-neutral-500 mb-4">Esta imagen se mostrará en la sección principal de la página de inicio. Se recomienda una imagen de alta calidad.</p>
              <input 
                type="file" 
                accept="image/*" 
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setIsUploadingHero(true);
                  try {
                    // Usar handleUpdateHero pasado desde App
                    const success = await handleUpdateHero(file);
                    if (success) {
                      // Leer archivo para preview local inmediato
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setHeroImagePreview(reader.result);
                      };
                      reader.readAsDataURL(file);
                      onNotify && onNotify('✅ Imagen del Hero actualizada');
                    } else {
                      onNotify && onNotify('❌ Error al subir imagen');
                    }
                  } catch (err) {
                    console.error('Error uploading hero image:', err);
                    onNotify && onNotify('❌ Error al subir imagen');
                  } finally {
                    setIsUploadingHero(false);
                  }
                }} 
                className="w-full text-sm mb-3 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:uppercase file:bg-amber-600 file:text-white hover:file:bg-amber-700 file:cursor-pointer file:transition-colors" 
                disabled={isUploadingHero}
              />
              {isUploadingHero && (
                <div className="flex items-center gap-2 text-amber-600 text-xs font-bold mb-3">
                  <div className="w-4 h-4 border-2 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
                  Procesando imagen...
                </div>
              )}
              {(heroImagePreview || heroImage) && (
                <div className="mt-4 relative inline-block">
                  <img 
                    src={heroImagePreview || heroImage} 
                    alt="Hero Preview" 
                    className="w-48 sm:w-64 h-auto max-h-48 object-contain rounded-xl shadow-lg transition-all duration-500" 
                  />
                  <button 
                    type="button" 
                    onClick={async () => {
                      const defaultImg = 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=1000';
                      setHeroImagePreview(defaultImg);
                      setHeroImage(defaultImg);
                      if (usingFirestore) {
                        await setDoc(doc(db, 'configuracion', 'hero'), { imageUrl: defaultImg, updatedAt: new Date().toISOString() }, { merge: true });
                      } else {
                        localStorage.setItem('verzing_hero_image', defaultImg);
                      }
                      onNotify && onNotify('Imagen del Hero restaurada');
                    }} 
                    className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1.5 hover:bg-rose-600 transition-colors shadow-lg"
                    title="Restaurar imagen por defecto"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Texto Drop (Hero)</label>
                  <input value={designData.dropText || ''} onChange={e => setDesignData(prev => ({ ...prev, dropText: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Título Principal (usa \n para saltos)</label>
                  <textarea value={designData.titleMain || ''} onChange={e => setDesignData(prev => ({ ...prev, titleMain: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" rows={3} />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Subtítulo Hero</label>
                  <input value={designData.subtitle || ''} onChange={e => setDesignData(prev => ({ ...prev, subtitle: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Mensaje de Bienvenida</label>
                  <input value={designData.welcomeMessage || ''} onChange={e => setDesignData(prev => ({ ...prev, welcomeMessage: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" />
                </div>
              </div>
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Misión</label>
                  <textarea value={designData.aboutMission || ''} onChange={e => setDesignData(prev => ({ ...prev, aboutMission: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" rows={3} />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Visión</label>
                  <textarea value={designData.aboutVision || ''} onChange={e => setDesignData(prev => ({ ...prev, aboutVision: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" rows={3} />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Métodos de Envío</label>
                  <input value={designData.shippingMethods || ''} onChange={e => setDesignData(prev => ({ ...prev, shippingMethods: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" />
                </div>
                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Métodos de Pago</label>
                  <input value={designData.paymentMethods || ''} onChange={e => setDesignData(prev => ({ ...prev, paymentMethods: e.target.value }))} className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border border-neutral-200 focus:border-amber-600 outline-none text-sm" />
                </div>

                <div>
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-neutral-400 mb-1.5 sm:mb-2 block">Imagen de Diseño (opcional, máx 1MB)</label>
                  <input type="file" accept="image/*" onChange={handleDesignImageUpload} className="w-full text-sm" />
                  {designData.designImage && (
                    <div className="mt-3 relative inline-block">
                      <img src={designData.designImage} alt="Preview" className="w-24 sm:w-32 h-18 sm:h-24 object-cover rounded-lg sm:rounded-xl shadow" />
                      <button type="button" onClick={() => setDesignData(prev => ({ ...prev, designImage: '' }))} className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1">
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3">
              <button onClick={handleSaveDesign} className="bg-amber-600 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 transition-all flex items-center justify-center gap-2">
                <Save size={14} className="sm:hidden" /><Save size={16} className="hidden sm:block" /> Guardar Cambios
              </button>
              <button onClick={() => setDesignData(DEFAULT_TEXTOS)} className="bg-neutral-100 text-neutral-600 px-5 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest hover:bg-neutral-200 transition-all">
                Restaurar Valores
              </button>
            </div>
          </div>
        )}

        {/* TAB: Inventario */}
        {adminTab === 'inventario' && (
          <AdminInventory
            products={products}
            createProduct={createProduct}
            updateProduct={updateProduct}
            deleteProduct={deleteProduct}
            usingFirestore={usingFirestore}
            heroImage={heroImage}
            setHeroImage={setHeroImage}
            onNotify={onNotify}
          />
        )}
      </div>
    </div>
  );
};

// --- CART DRAWER ---
const CartDrawer = ({ isOpen, onClose, cart, removeFromCart, clearCart, currentUser, userProfile, onUseCoupon }) => {
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  if (!isOpen) return null;

  // Calcular si hay un item con cupón
  // Productos que ya no se pueden pedir (agotados o borrados del catálogo)
  const blockedItems = cart.filter(item => item.soldOut || item.unavailable);
  const couponItem = cart.find(item => item.hasCouponApplied);
  const hasCouponInCart = !!couponItem;

  // Calcular total considerando el descuento del cupón
  const total = cart.reduce((sum, item) => {
    const basePrice = priceOf(item);
    // Si este item tiene cupón, aplicar 15% de descuento
    const finalPrice = item.hasCouponApplied ? Math.round(Number(basePrice) * 0.85) : Number(basePrice);
    return sum + finalPrice;
  }, 0);

  // Total sin descuento (para mostrar el ahorro)
  const totalWithoutDiscount = cart.reduce((sum, item) => {
    const basePrice = priceOf(item);
    return sum + Number(basePrice);
  }, 0);

  const savings = totalWithoutDiscount - total;

  const handleCheckoutWhatsApp = async () => {
    if (cart.length === 0) {
      alert('Tu carrito está vacío');
      return;
    }

    if (isRedeeming || isProcessing) return; // Prevenir doble clic

    if (blockedItems.length) {
      alert('Hay productos agotados en tu carrito. Quítalos para continuar con el pedido.');
      return;
    }

    setIsProcessing(true); // Bloquear múltiples clics

    const phone = (WHATSAPP_NUMBER || '').toString().replace(/\D/g, '');
    if (!phone) {
      alert('Número de WhatsApp no configurado');
      setIsProcessing(false);
      return;
    }

    // Si hay un item con cupón, redimir el cupón ANTES de continuar
    if (hasCouponInCart && onUseCoupon) {
      setIsRedeeming(true);
      const redeemed = await onUseCoupon();
      setIsRedeeming(false);
      
      if (!redeemed) {
        alert('Tu cupón ya fue utilizado. Por favor, actualiza tu carrito.');
        setIsProcessing(false);
        return; // No continuar si el cupón ya fue usado
      }
    }

    // Construir mensaje detallado
    let message = `¡Hola Verzing! 👋\n\nQuiero finalizar mi compra:\n\n`;
    
    cart.forEach((item, index) => {
      const basePrice = priceOf(item);
      const finalPrice = item.hasCouponApplied ? Math.round(Number(basePrice) * 0.85) : Number(basePrice);
      
      message += `${index + 1}. *${item.name}*\n`;
      message += `   Talla: ${item.selectedSize}\n`;
      
      if (item.hasCouponApplied) {
        message += `   🎟️ CUPÓN 15% OFF APLICADO\n`;
        message += `   Precio original: $${Number(basePrice).toLocaleString('es-CO')}\n`;
        message += `   *Precio con descuento: $${finalPrice.toLocaleString('es-CO')}*\n\n`;
      } else {
        message += `   Precio: $${finalPrice.toLocaleString('es-CO')}\n\n`;
      }
    });

    message += `-------------------\n`;
    if (hasCouponInCart) {
      message += `Subtotal: $${totalWithoutDiscount.toLocaleString('es-CO')}\n`;
      message += `Descuento cupón: -$${savings.toLocaleString('es-CO')}\n`;
    }
    message += `*TOTAL: $${total.toLocaleString('es-CO')}*\n\n`;
    message += `👤 Cliente: ${currentUser || 'No registrado'}\n`;
    message += `¿Está disponible mi pedido?`;

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    // Detectar si es móvil
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    // En móvil usar location.href para evitar bloqueo de popup
    // En PC usar window.open para abrir en nueva pestaña
    if (isMobile) {
      window.location.href = whatsappUrl;
    } else {
      window.open(whatsappUrl, '_blank');
    }
    
    // Limpiar carrito después de enviar a WhatsApp
    if (clearCart) clearCart();
    setIsProcessing(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-white w-full max-w-md h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tighter">Tu Carrito</h2>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest">{cart.length} {cart.length === 1 ? 'producto' : 'productos'}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <ShoppingCart size={48} className="text-neutral-200 mb-4" />
              <p className="text-neutral-400 font-bold uppercase text-xs tracking-widest">Tu carrito está vacío</p>
              <p className="text-neutral-300 text-[10px] mt-2">Explora nuestro catálogo y añade productos</p>
            </div>
          ) : (
            cart.map((item, index) => {
              const basePrice = priceOf(item);
              const finalPrice = item.hasCouponApplied ? Math.round(Number(basePrice) * 0.85) : Number(basePrice);
              
              return (
                <div key={`${item.id}-${item.selectedSize}-${index}`} className={`flex gap-4 p-4 rounded-2xl group transition-colors relative ${item.hasCouponApplied ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-200' : 'bg-neutral-50 hover:bg-neutral-100'}`}>
                  {/* Badge de cupón */}
                  {item.hasCouponApplied && (
                    <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-white text-[8px] font-black uppercase px-2 py-1 rounded-full shadow-lg flex items-center gap-1">
                      <Gift size={10} />
                      15% OFF
                    </div>
                  )}
                  
                  <div className="w-20 h-20 bg-white rounded-xl overflow-hidden flex-shrink-0">
                    <img src={coverOf(item)} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm truncate uppercase">{item.name}</h4>
                    <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest">{item.brand} • Talla {item.selectedSize}</p>
                    {(item.soldOut || item.unavailable) && (
                      <p className="mt-1 inline-block text-[10px] font-bold uppercase bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">Agotado · quítalo del carrito</p>
                    )}
                    
                    {item.hasCouponApplied ? (
                      <div className="mt-1">
                        <p className="text-[10px] text-neutral-400 line-through">${Number(basePrice).toLocaleString('es-CO')}</p>
                        <p className="font-black text-amber-600">${finalPrice.toLocaleString('es-CO')}</p>
                      </div>
                    ) : (
                      <p className="font-black text-amber-600 mt-1">${finalPrice.toLocaleString('es-CO')}</p>
                    )}
                  </div>
                  <button 
                    onClick={() => removeFromCart(index)}
                    className="p-2 text-neutral-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all self-start"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer con Total y Botón */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-neutral-100 space-y-4 bg-white">
            {/* Mostrar ahorro si hay cupón */}
            {hasCouponInCart && (
              <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2">
                <Gift size={16} className="text-amber-600" />
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-amber-700 uppercase">Cupón aplicado</p>
                  <p className="text-[9px] text-amber-600">Ahorras ${savings.toLocaleString('es-CO')} en este pedido</p>
                </div>
              </div>
            )}
            
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold uppercase text-neutral-400">Total</span>
              <div className="text-right">
                {hasCouponInCart && (
                  <span className="text-sm text-neutral-400 line-through mr-2">${totalWithoutDiscount.toLocaleString('es-CO')}</span>
                )}
                <span className="text-2xl font-black text-amber-600">${total.toLocaleString('es-CO')}</span>
              </div>
            </div>
            <button 
              onClick={handleCheckoutWhatsApp}
              disabled={isRedeeming}
              className={`w-full bg-black text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-amber-600 transition-all flex items-center justify-center gap-2 shadow-xl ${isRedeeming ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isRedeeming ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Procesando...
                </>
              ) : (
                <>
                  <MessageCircle size={16} />
                  Finalizar por WhatsApp
                </>
              )}
            </button>
            <p className="text-[9px] text-neutral-400 text-center">Te responderemos en minutos para confirmar disponibilidad</p>
          </div>
        )}
      </div>
    </div>
  );
};

// --- APP PRINCIPAL ---

const SizeGuide = ({ onBack }) => {
  const [gender, setGender] = useState('men');
  const [selectedSize, setSelectedSize] = useState(40);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);

  // Datos de referencia (Talla EU vs Medida en CM)
  const sizeData = {
    men: [
      { eu: 38, cm: 24.5 }, { eu: 39, cm: 25 }, { eu: 40, cm: 25.5 },
      { eu: 41, cm: 26 }, { eu: 42, cm: 26.5 }, { eu: 43, cm: 27.5 }, { eu: 44, cm: 28 }
    ],
    women: [
      { eu: 35, cm: 22 }, { eu: 36, cm: 22.5 }, { eu: 37, cm: 23.5 },
      { eu: 38, cm: 24 }, { eu: 39, cm: 25 }, { eu: 40, cm: 25.5 }
    ]
  };

  const currentMeasure = sizeData[gender].find(s => s.eu === selectedSize) || sizeData[gender][0];
  const shoeScale = (currentMeasure.cm / 30) * 100;

  // Map cm to a hue-rotate value (-60deg .. +60deg)
  const sizesArr = sizeData[gender];
  const minCm = sizesArr[0].cm;
  const maxCm = sizesArr[sizesArr.length - 1].cm;
  const hue = ((currentMeasure.cm - minCm) / (maxCm - minCm)) * 120 - 60;
  const imgFilter = `hue-rotate(${hue}deg) saturate(1.05) contrast(0.98)`;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setLightboxOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 md:p-10 bg-white rounded-2xl sm:rounded-[3rem] border-2 border-neutral-100 shadow-sm animate-in fade-in slide-in-from-bottom-6 duration-700">
      {/* Header con Botón Volver */}
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 sm:mb-12 gap-4 sm:gap-6">
        <div className="text-center sm:text-left">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tighter italic leading-none">Guía de Tallas</h2>
          <p className="text-neutral-400 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 sm:mt-2 flex items-center justify-center sm:justify-start gap-2">
            <span className="w-3 sm:w-4 h-[1px] bg-amber-600"></span> Ajuste de Precisión Verzing
          </p>
        </div>
        <button 
          onClick={() => onBack && onBack()} 
          className="group flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 sm:py-3 bg-neutral-50 hover:bg-black hover:text-white rounded-xl sm:rounded-2xl transition-all duration-300 border border-neutral-100"
        >
          <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest">Cerrar Guía</span>
          <X size={14} className="sm:hidden group-hover:rotate-90 transition-transform" />
          <X size={16} className="hidden sm:block group-hover:rotate-90 transition-transform" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start">
        {/* COLUMNA IZQUIERDA: Visualización y Fotos (7/12) */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          {/* Contenedor del Zapato a Escala */}
          <div className="relative flex flex-col items-center justify-center bg-neutral-50 rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-6 md:p-10 h-[280px] sm:h-[350px] md:h-[450px] border border-neutral-100 overflow-hidden shadow-inner">
            <div className="absolute top-3 left-3 sm:top-6 sm:left-6 flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] font-black uppercase text-amber-600 bg-white/80 backdrop-blur px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg shadow-sm">
              <Maximize2 size={10} className="sm:hidden" />
              <Maximize2 size={12} className="hidden sm:block" /> Escala Real Relativa
            </div>
            
            <div 
              className="transition-all duration-700 ease-out flex flex-col items-center"
              style={{ width: `${shoeScale}%`, maxWidth: '90%' }}
            >
              <img 
                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=800" 
                alt="Escala" 
                className="w-full drop-shadow-[0_20px_20px_rgba(0,0,0,0.12)] sm:drop-shadow-[0_35px_35px_rgba(0,0,0,0.15)] grayscale hover:grayscale-0 transition-all duration-500 cursor-crosshair"
                style={{ filter: imgFilter, transition: 'filter 0.5s ease' }}
              />
              {/* Regla Inferior */}
              <div className="w-full h-[2px] bg-black mt-4 sm:mt-6 relative">
                <div className="absolute -left-0.5 -top-1 w-1 h-2 sm:h-3 bg-black"></div>
                <div className="absolute -right-0.5 -top-1 w-1 h-2 sm:h-3 bg-black"></div>
                <div className="absolute -bottom-7 sm:-bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center">
                  <span className="text-[10px] sm:text-[11px] font-black tracking-tighter bg-black text-white px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">{currentMeasure.cm} CM</span>
                </div>
              </div>
            </div>
          </div>

          {/* GALERÍA DE 2 IMÁGENES */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[Tabladetallas, Comomedir].map((src, idx) => (
              <div key={idx} className="group relative h-36 sm:h-48 md:h-56 lg:h-64 rounded-xl sm:rounded-2xl md:rounded-[2rem] overflow-hidden border border-neutral-100 shadow-sm cursor-zoom-in flex items-center justify-center bg-neutral-50">
                <img
                  src={src}
                  alt={idx === 0 ? 'Tabla de tallas' : 'Cómo medir'}
                  className="w-full h-full object-contain p-2 sm:p-4 group-hover:scale-105 transition-transform duration-500"
                  onClick={() => { setLightboxSrc(src); setLightboxOpen(true); }}
                />
                <div className="absolute inset-0 bg-black/6 group-hover:bg-transparent transition-colors pointer-events-none"></div>
              </div>
            ))}
          </div>

          {/* Lightbox modal para ampliar imagen */}
          {lightboxOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-4">
              <div className="absolute inset-0 bg-black/80" onClick={() => setLightboxOpen(false)}></div>
              <div className="relative max-w-4xl w-full z-50">
                <button onClick={() => setLightboxOpen(false)} className="absolute top-2 right-2 sm:top-3 sm:right-3 z-50 p-1.5 sm:p-2 bg-white rounded-full">
                  <X size={16} className="sm:hidden" />
                  <X size={20} className="hidden sm:block" />
                </button>
                <img src={lightboxSrc} alt="Ampliada" className="w-full max-h-[85vh] sm:max-h-[90vh] object-contain rounded-lg sm:rounded-xl" />
              </div>
            </div>
          )}
        </div>

        {/* COLUMNA DERECHA: Controles (5/12) */}
        <div className="lg:col-span-5 space-y-5 sm:space-y-8 bg-neutral-50/50 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-[2.5rem] border border-neutral-100">
          <div>
            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-4 sm:mb-6 text-center">Selecciona Categoría</p>
            <div className="flex bg-white p-1 sm:p-1.5 rounded-xl sm:rounded-2xl shadow-sm border border-neutral-100">
              <button 
                onClick={() => { setGender('men'); setSelectedSize(40); }}
                className={`flex-1 py-3 sm:py-4 rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] transition-all ${gender === 'men' ? 'bg-black text-white shadow-lg' : 'text-neutral-400 hover:text-black'}`}
              >Hombres</button>
              <button 
                onClick={() => { setGender('women'); setSelectedSize(37); }}
                className={`flex-1 py-3 sm:py-4 rounded-lg sm:rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] transition-all ${gender === 'women' ? 'bg-black text-white shadow-lg' : 'text-neutral-400 hover:text-black'}`}
              >Mujeres</button>
            </div>
          </div>

          <div>
            <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest mb-4 sm:mb-6 block text-neutral-400 text-center">Talla Europea (EU)</label>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {sizeData[gender].map((item) => (
                <button
                  key={item.eu}
                  onClick={() => setSelectedSize(item.eu)}
                  className={`py-3 sm:py-5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black transition-all border-2 ${selectedSize === item.eu ? 'border-amber-600 bg-amber-600 text-white scale-105 shadow-md' : 'border-white bg-white hover:border-neutral-200 shadow-sm'}`}
                >
                  {item.eu}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl md:rounded-[2rem] border border-neutral-100 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-16 sm:w-24 h-16 sm:h-24 bg-amber-50 rounded-bl-full -mr-6 sm:-mr-10 -mt-6 sm:-mt-10 transition-all group-hover:bg-amber-100"></div>
            <div className="relative z-10">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-600 mb-1 sm:mb-2">Medida Interna</p>
              <div className="flex items-baseline gap-1 sm:gap-2">
                <span className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter">{currentMeasure.cm}</span>
                <span className="text-sm sm:text-lg font-bold text-neutral-400 uppercase">cm</span>
              </div>
              <div className="mt-4 sm:mt-6 flex items-center gap-2 sm:gap-3 text-[8px] sm:text-[9px] font-bold uppercase text-neutral-500 bg-neutral-50 p-2 sm:p-3 rounded-lg sm:rounded-xl">
                <ShieldCheck size={12} className="text-amber-600 sm:hidden" />
                <ShieldCheck size={14} className="text-amber-600 hidden sm:block" /> Ajuste Sugerido Verzing
              </div>
            </div>
          </div>
          
          <button className="w-full bg-black text-white py-4 sm:py-6 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] hover:bg-amber-600 transition-all shadow-xl shadow-black/5">
            Confirmar Disponibilidad
          </button>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // Session (username + role) persisted as verzing_session
  const [currentUser, setCurrentUser] = useState(() => {
    const s = localStorage.getItem('verzing_session');
    if (!s) return null;
    const parsed = JSON.parse(s);
    return parsed.displayName || parsed.username || null;
  });
  const [userRole, setUserRole] = useState(() => {
    const s = localStorage.getItem('verzing_session');
    return s ? JSON.parse(s).role : null;
  });
  // Notification message (used to show cross-tab updates)
  const [notif, setNotif] = useState('');

  // Firestore usage detection (env vars OR firebase config present)
  const usingFirestore = Boolean((import.meta.env.VITE_FIREBASE_PROJECT_ID && import.meta.env.VITE_FIREBASE_API_KEY) || firebaseConfigured);

  // Check whether the app has been initialized before
  const initialSaved = localStorage.getItem('verzing_products');
  const wasInitialized = localStorage.getItem('verzing_initialized') === '1';

  const [products, setProducts] = useState(() => {
    // If Firestore is enabled, don't load cached local data to avoid stale overrides
    if (usingFirestore) return [];
    if (initialSaved) return JSON.parse(initialSaved);
    // Only seed defaults on absolute first run
    return !wasInitialized ? DEFAULT_PRODUCTS : [];
  });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [searchSignal, setSearchSignal] = useState(0); // la lupa del menú enfoca el buscador
  const [introDone, setIntroDone] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Helper para obtener la clave del carrito basada en el usuario
  const getCartKey = (uid) => uid ? `verzing_cart_${uid}` : 'verzing_cart_guest';
  
  // Inicializar carrito basado en la sesión actual
  const [cart, setCart] = useState(() => {
    const session = localStorage.getItem('verzing_session');
    const uid = session ? JSON.parse(session).uid : null;
    const cartKey = uid ? `verzing_cart_${uid}` : 'verzing_cart_guest';
    const saved = localStorage.getItem(cartKey);
    return saved ? JSON.parse(saved) : [];
  });
  const [isHeaderSticky, setIsHeaderSticky] = useState(false);
  const [activeTab, setActiveTab] = useState('shop');
  const [isLoading, setIsLoading] = useState(true); // Estado de carga para productos
  const [isLoadingHero, setIsLoadingHero] = useState(true); // Estado de carga para Hero (imagen + textos)

  // --- PERFIL DE USUARIO Y CUPONES ---
  const [userProfile, setUserProfile] = useState(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSurveyOpen, setIsSurveyOpen] = useState(false);
  const [userUid, setUserUid] = useState(() => {
    const s = localStorage.getItem('verzing_session');
    return s ? JSON.parse(s).username : null;
  });

  // CMS texts loaded from Firestore (or defaults) - Inicializado como null hasta verificar storage
  const [cmsTextos, setCmsTextos] = useState(null);
  
  // Hero image URL (editable desde AdminPanel) - Inicializado como null hasta verificar storage
  const DEFAULT_HERO_IMAGE = 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&q=80&w=1000';
  const [heroImage, setHeroImage] = useState(null);

  // --- BARRA DE ANUNCIOS CONFIGURABLE ---
  const DEFAULT_ANNOUNCEMENT = {
    text: '🎁 15% OFF en tu primera compra • Regístrate y completa la encuesta en "Mi Perfil" • El cupón se aplica al contactar por WhatsApp',
    bgColor: '#d97706', // amber-600
    textColor: '#ffffff',
    enabled: true
  };
  const [announcementConfig, setAnnouncementConfig] = useState(DEFAULT_ANNOUNCEMENT);

  // Cargar heroImage y cmsTextos desde localStorage o Firestore al montar
  useEffect(() => {
    const loadHeroData = async () => {
      setIsLoadingHero(true);
      
      // Delay mínimo para que el skeleton sea visible (mejor UX)
      const minDelay = new Promise(resolve => setTimeout(resolve, 600));
      
      let loadedTextos = DEFAULT_TEXTOS;
      let loadedImage = DEFAULT_HERO_IMAGE;
      
      try {
        // Cargar textos desde localStorage primero
        const savedTextos = localStorage.getItem('verzing_textos');
        if (savedTextos) {
          loadedTextos = { ...DEFAULT_TEXTOS, ...JSON.parse(savedTextos) };
        }
        
        // Cargar imagen desde localStorage primero
        const savedImage = localStorage.getItem('verzing_hero_image');
        if (savedImage) {
          loadedImage = savedImage;
        }
        
        // Si usa Firestore, verificar si hay datos más recientes
        if (usingFirestore) {
          // Cargar textos desde Firestore
          const cfgRef = doc(db, 'configuracion', 'textos_web');
          const snap = await getDoc(cfgRef);
          if (snap && snap.exists()) {
            loadedTextos = { ...DEFAULT_TEXTOS, ...snap.data() };
          }
          
          // Cargar imagen desde Firestore
          const heroRef = doc(db, 'configuracion', 'hero');
          const heroSnap = await getDoc(heroRef);
          if (heroSnap && heroSnap.exists() && heroSnap.data().imageUrl) {
            loadedImage = heroSnap.data().imageUrl;
            // Guardar en localStorage para próximas cargas
            localStorage.setItem('verzing_hero_image', loadedImage);
          }
          
          // Cargar configuración de barra de anuncios desde Firestore
          const announcementRef = doc(db, 'configuracion', 'announcement_bar');
          const announcementSnap = await getDoc(announcementRef);
          if (announcementSnap && announcementSnap.exists()) {
            setAnnouncementConfig({ ...DEFAULT_ANNOUNCEMENT, ...announcementSnap.data() });
          }
        }
        
        // Esperar el delay mínimo antes de mostrar
        await minDelay;
        
        setCmsTextos(loadedTextos);
        setHeroImage(loadedImage);
      } catch (err) {
        console.error('Error loading hero data:', err);
        await minDelay;
        setCmsTextos(DEFAULT_TEXTOS);
        setHeroImage(DEFAULT_HERO_IMAGE);
      } finally {
        setIsLoadingHero(false);
      }
    };
    loadHeroData();
  }, [usingFirestore]);

  // Función para actualizar heroImage desde AdminPanel usando FileReader
  const handleUpdateHero = async (file) => {
    if (!file) return;
    setIsLoadingHero(true); // Activar estado de carga
    try {
      // Con Firestore: subir a Storage y guardar sólo la URL. Sin Firestore: data URL local.
      const imageUrl = usingFirestore ? await uploadHeroImage(file) : await compressImageFile(file, 1.5);
      setHeroImage(imageUrl);
      localStorage.setItem('verzing_hero_image', imageUrl);

      if (usingFirestore) {
        await setDoc(doc(db, 'configuracion', 'hero'), {
          imageUrl,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
      setIsLoadingHero(false); // Desactivar estado de carga
      return true;
    } catch (err) {
      console.error('Error updating hero image:', err);
      if (String(err?.code || '').startsWith('storage/')) alert('❌ ' + storageErrorMessage(err));
      setIsLoadingHero(false); // Desactivar en caso de error
      return false;
    }
  };

  // Seed admin user on first run

  // --- SUSCRIPCIÓN EN TIEMPO REAL AL PERFIL DEL USUARIO (Firestore) ---
  useEffect(() => {
    if (!usingFirestore || !userUid) {
      setUserProfile(null);
      return;
    }

    const userDocRef = doc(db, 'users', userUid);
    const unsub = onSnapshot(userDocRef, async (snap) => {
      if (snap.exists()) {
        setUserProfile({ id: snap.id, ...snap.data() });
      } else {
        // Crear documento de usuario si no existe
        const newProfile = {
          displayName: currentUser || '',
          instagram: '',
          hasCoupon: false,
          couponUsedAt: null,
          surveyAnswers: null,
          createdAt: new Date().toISOString()
        };
        await setDoc(userDocRef, newProfile);
        setUserProfile({ id: userUid, ...newProfile });
      }
    }, (err) => {
      console.error('Error subscribing to user profile:', err);
    });

    return () => unsub();
  }, [usingFirestore, userUid, currentUser]);

  // --- FUNCIONES DE PERFIL Y CUPÓN ---
  const updateUserProfile = async (updates) => {
    if (!usingFirestore || !userUid) return;
    try {
      const userDocRef = doc(db, 'users', userUid);
      await updateDoc(userDocRef, {
        ...updates,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error updating user profile:', err);
    }
  };

  const completeSurvey = async (answers) => {
    if (!usingFirestore || !userUid) return;
    try {
      const userDocRef = doc(db, 'users', userUid);
      await updateDoc(userDocRef, {
        surveyAnswers: answers,
        hasCoupon: true,
        surveyCompletedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error completing survey:', err);
    }
  };

  // Ref para prevenir múltiples llamadas simultáneas (ej: dos pestañas)
  const couponRedemptionInProgress = useRef(false);

  // Función robusta para redimir cupón (protección contra doble uso)
  const redeemCoupon = async () => {
    // Verificaciones de seguridad
    if (!usingFirestore || !userUid) {
      console.warn('redeemCoupon: Firestore no disponible o usuario no logueado');
      return false;
    }
    
    // Prevenir ejecución simultánea en la misma pestaña
    if (couponRedemptionInProgress.current) {
      console.warn('redeemCoupon: Redención ya en progreso');
      return false;
    }
    
    // Verificar estado local antes de intentar actualizar
    if (!userProfile?.hasCoupon) {
      console.warn('redeemCoupon: Usuario no tiene cupón activo');
      return false;
    }
    
    couponRedemptionInProgress.current = true;
    
    try {
      const userDocRef = doc(db, 'users', userUid);
      
      // Verificar estado en Firestore antes de actualizar (protección contra dos pestañas)
      const currentDoc = await getDoc(userDocRef);
      if (!currentDoc.exists() || currentDoc.data().hasCoupon !== true) {
        console.warn('redeemCoupon: Cupón ya fue usado (verificación en Firestore)');
        couponRedemptionInProgress.current = false;
        return false;
      }
      
      // Actualizar Firestore: invalidar cupón
      await updateDoc(userDocRef, {
        hasCoupon: false,
        couponUsedAt: serverTimestamp(),
        couponUsedProduct: selectedProduct?.name || 'Producto no especificado'
      });
      
      console.log('✅ Cupón redimido exitosamente');
      couponRedemptionInProgress.current = false;
      return true;
    } catch (err) {
      console.error('Error redeeming coupon:', err);
      couponRedemptionInProgress.current = false;
      return false;
    }
  };

  // La sesión real la decide Firebase: si la cuenta ya no está activa se cierra aquí también,
  // y el rol de admin se recalcula con el correo verificado (no se confía en lo guardado en el navegador).
  useEffect(() => {
    if (!usingFirestore) return;
    return onAuthStateChanged(auth, (fbUser) => {
      const raw = localStorage.getItem('verzing_session');
      let saved = null;
      try { saved = raw ? JSON.parse(raw) : null; } catch { saved = null; }
      if (!fbUser) {
        if (saved) {
          localStorage.removeItem('verzing_session');
          setCurrentUser(null);
          setUserRole(null);
          setUserUid(null);
          setUserProfile(null);
        }
        return;
      }
      const role = isAdminEmail(fbUser.email) && fbUser.emailVerified ? 'admin' : 'user';
      const displayName = saved?.displayName || fbUser.displayName || fbUser.email || '';
      localStorage.setItem('verzing_session', JSON.stringify({ ...(saved || {}), username: fbUser.uid, uid: fbUser.uid, email: fbUser.email || '', displayName, role }));
      setCurrentUser(displayName);
      setUserRole(role);
      setUserUid(fbUser.uid);
    });
  }, [usingFirestore]);

  // Broadcast channel ref for real-time updates across tabs
  const bcRef = useRef(null);

  useEffect(() => {
    if ('BroadcastChannel' in window) {
      bcRef.current = new BroadcastChannel('verzing_updates');
      bcRef.current.onmessage = (ev) => {
        const data = ev.data;
        if (!data) return;
        if (data.type === 'products_update' && data.products) {
          setProducts(data.products);
          setNotif(data.action === 'create' ? 'Nuevo producto agregado' : 'Catálogo actualizado');
          setTimeout(() => setNotif(''), 4000);
        }
        if (data.type === 'session_update') {
          // optional: update session from other tabs
          if (data.session) {
            setCurrentUser(data.session.displayName || data.session.username || null);
            setUserRole(data.session.role || null);
          }
        }
      };
      return () => bcRef.current.close();
    }
  }, []);

  // (usingFirestore already computed above)

  // If Firestore is enabled, subscribe to the productos collection in real time
  useEffect(() => {
    if (!usingFirestore) {
      // Si no usa Firestore, los productos ya están cargados desde localStorage
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const q = query(collection(db, 'productos'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      // Normalize data so Firestore doc ID always wins (over any id in the body)
      const docs = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      // Deduplicate by ID just in case the snapshot contains duplicates
      const unique = Array.from(new Map(docs.map(d => [String(d.id), d])).values());
      if (unique.length !== docs.length) console.warn('onSnapshot: removed duplicate docs in snapshot');
      // Replace local state with authoritative Firestore data
      console.log('onSnapshot: received', unique.length, 'productos');
      setProducts(unique);
      setIsLoading(false); // Datos listos, ocultar skeletons
    }, (err) => {
      // eslint-disable-next-line no-console
      console.error('Firestore onSnapshot error', err);
      setIsLoading(false); // Incluso en error, ocultar loading
    });
    return () => unsub();
  }, [usingFirestore]);

  // If this is the absolute first run and we seeded DEFAULT_PRODUCTS above, persist that seed
  useEffect(() => {
    if (usingFirestore) return;
    const savedNow = localStorage.getItem('verzing_products');
    if (!savedNow && products && products.length > 0) {
      localStorage.setItem('verzing_products', JSON.stringify(products));
      localStorage.setItem('verzing_initialized', '1');
    }
  }, []); // run once

  useEffect(() => {
    if (!usingFirestore) localStorage.setItem('verzing_products', JSON.stringify(products));
  }, [products, usingFirestore]);

  // Sync across tabs/windows: watch for localStorage changes
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'verzing_products' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setProducts(parsed);
          setNotif('Catálogo actualizado por otro administrador');
          setTimeout(() => setNotif(''), 4000);
        } catch (err) {
          // ignore
        }
      }

      if (e.key === 'verzing_session') {
        if (e.newValue) {
          try {
            const s = JSON.parse(e.newValue);
            setCurrentUser(s.displayName || s.username || null);
            setUserRole(s.role || null);
          } catch (err) {
            // ignore
          }
        } else {
          setCurrentUser(null);
          setUserRole(null);
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Handle notifications & announcements from AdminPanel (and broadcast when admin makes changes)
  const handleNotify = (msg) => {
    if (!msg) return;
    // backward-compatible: simple string messages
    if (typeof msg === 'string') {
      setNotif(msg);
      setTimeout(() => setNotif(''), 4000);
      return;
    }

    // msg: { action, product, id, products, message }
    const { action, products: updatedProducts, message } = msg;
    if (message) setNotif(message);
    else setNotif(action === 'create' ? 'Producto creado' : 'Catálogo actualizado');
    setTimeout(() => setNotif(''), 4000);

    // Broadcast to other tabs immediately
    if (bcRef.current && updatedProducts) {
      bcRef.current.postMessage({ type: 'products_update', action, products: updatedProducts });
    }
  };

  // Firestore CRUD helpers (fallback to localStorage when not configured)
  const createProduct = async (product) => {
    if (!usingFirestore) {
      const newProduct = { ...product, id: Date.now() };
      // Use updater to avoid stale closures
      setProducts(prev => {
        const updated = [...prev, newProduct];
        localStorage.setItem('verzing_products', JSON.stringify(updated));
        handleNotify({ action: 'create', product: newProduct, products: updated, message: 'Producto creado' });
        return updated;
      });
      return newProduct;
    }

    // If the product already carries an ID (e.g., Date.now() from admin UI), use it as the document ID
    if (product.id) {
      const idStr = String(product.id);
      const productRef = doc(db, 'productos', idStr);
      await setDoc(productRef, { ...product, createdAt: serverTimestamp() });
      return { id: idStr, ...product };
    }

    // Otherwise use addDoc to let Firestore generate an ID
    const col = collection(db, 'productos');
    const docRef = await addDoc(col, { ...product, createdAt: serverTimestamp() });
    return { id: docRef.id, ...product };
  }; 

  const updateProduct = async (id, product) => {
    if (!usingFirestore) {
      // Use updater function to avoid stale closures and add debug logs
      setProducts(prev => {
        const updated = prev.map(p => {
          console.log("updateProduct mapping - ID buscado:", id, "ID en lista:", p.id);
          return String(p.id) === String(id) ? { ...product, id } : p;
        });
        // Persist immediately to localStorage
        localStorage.setItem('verzing_products', JSON.stringify(updated));
        handleNotify({ action: 'update', product: { ...product, id }, products: updated, message: 'Producto actualizado' });
        return updated;
      });
      return;
    }
    // Ensure Firestore ID is a string
    const productRef = doc(db, 'productos', String(id));
    await setDoc(productRef, { ...product, updatedAt: serverTimestamp() }, { merge: true });
  }; 

  const deleteProduct = async (id) => {
    const idStr = String(id);
    try {
      if (usingFirestore) {
        console.log('Intentando borrar ID:', idStr);

        const docRef = doc(db, 'productos', idStr);
        // Verify document exists before deleting
        const snap = await getDoc(docRef);
        if (!snap.exists()) {
          console.warn('deleteProduct: documento no encontrado en Firestore para ID:', idStr);
          alert('❌ El documento no existe en Firestore o el ID no coincide. Revisa la consola de Firebase para confirmar el nombre del documento.');
          return;
        }

        // Await delete in Firestore first — only on success we update UI
        await deleteDoc(docRef);

        // After successful delete, update local UI to match Firestore
        setProducts(prev => {
          const updated = prev.filter(p => String(p.id) !== idStr);
          handleNotify({ action: 'delete', id: idStr, products: updated, message: 'Producto eliminado' });
          return updated;
        });

        console.log(`Producto ${idStr} eliminado en Firestore.`);
        return;
      }

      // Non-Firestore: update UI and persist to localStorage immediately
      setProducts(prev => {
        const updated = prev.filter(p => String(p.id) !== idStr);
        localStorage.setItem('verzing_products', JSON.stringify(updated));
        handleNotify({ action: 'delete', id: idStr, products: updated, message: 'Producto eliminado' });
        return updated;
      });

      console.log(`Producto ${idStr} eliminado en local.`);
    } catch (err) {
      console.error('Error eliminando producto:', err);
      alert('❌ No se pudo eliminar el producto: ' + (err?.message || err));
      throw err;
    }
  };

  // Migrate current local products to Firestore (overwrites by id)
  const migrateProductsToFirestore = async (items) => {
    if (!usingFirestore) throw new Error('Firestore no está habilitado');
    if (!Array.isArray(items) || items.length === 0) throw new Error('No hay productos para migrar');

    // Quick size check for data URLs (warn if any are large)
    const oversized = items.filter(p => {
      const img = p.image;
      return typeof img === 'string' && img.startsWith('data:') && img.length > 500000; // ~500KB
    });
    if (oversized.length) {
      throw new Error(`Hay ${oversized.length} imagenes en formato DataURL muy grandes. Sube las imágenes a Storage o reduce su tamaño antes de migrar.`);
    }

    let success = 0;
    let fail = 0;
    for (const p of items) {
      try {
        const docId = String(p.id || Date.now());
        await setDoc(doc(db, 'productos', docId), { ...p, createdAt: serverTimestamp() });
        success++;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('migrate error', err);
        fail++;
      }
    }

    // Notify and return summary
    handleNotify({ action: 'migrate', products: items, message: `Migrados: ${success}, errores: ${fail}` });
    return { success, fail };
  };


  // Keep selected product in sync when products change (reflect edits or delete)
  useEffect(() => {
    if (!selectedProduct) return;
    const updated = products.find(p => p.id === selectedProduct.id);
    setSelectedProduct(updated || null);
  }, [products, selectedProduct]);

  useEffect(() => {
    const handleScroll = () => setIsHeaderSticky(window.scrollY > 300);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogin = (user) => {
    const displayName = (user.firstName || user.lastName) ? `${(user.firstName || '').trim()} ${(user.lastName || '').trim()}`.trim() : (user.email || user.username);
    const uid = user.uid || user.username;
    // Rol admin: cuentas de Firebase cuyo correo está en ADMIN_EMAILS (src/adminConfig.js)
    const role = isAdminEmail(user.email) && auth.currentUser?.emailVerified ? 'admin' : 'user';
    
    // Guardar carrito de invitado antes de cambiar de usuario
    const guestCartKey = 'verzing_cart_guest';
    const userCartKey = `verzing_cart_${uid}`;
    
    // Cargar carrito del usuario (si existe) o mantener el actual si es nuevo usuario
    const savedUserCart = localStorage.getItem(userCartKey);
    const currentGuestCart = localStorage.getItem(guestCartKey);
    
    if (savedUserCart) {
      // Usuario tiene carrito guardado - cargarlo
      setCart(JSON.parse(savedUserCart));
    } else if (currentGuestCart && JSON.parse(currentGuestCart).length > 0) {
      // Usuario nuevo con items en carrito de invitado - transferir
      const guestItems = JSON.parse(currentGuestCart);
      setCart(guestItems);
      localStorage.setItem(userCartKey, JSON.stringify(guestItems));
    }
    // Limpiar carrito de invitado después del login
    localStorage.removeItem(guestCartKey);
    
    setCurrentUser(displayName);
    setUserRole(role);
    setUserUid(uid); // Usar uid de Firebase para el perfil en Firestore
    localStorage.setItem('verzing_session', JSON.stringify({ 
      username: uid, 
      uid: uid,
      role, 
      displayName,
      email: user.email || '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      isGoogleUser: user.isGoogleUser || false
    }));
  };

  const handleLogout = async () => {
    // Cerrar sesión de Firebase siempre (el admin por correo también usa Firebase;
    // para el admin local es inofensivo)
    try {
      await logout(); // Firebase signOut
    } catch (err) {
      console.error('Logout error:', err);
    }
    // El carrito del usuario ya está guardado en localStorage con su clave única
    // Limpiar el estado del carrito (el usuario verá carrito vacío como invitado)
    setCart([]);
    setCurrentUser(null);
    setUserRole(null);
    setUserUid(null);
    setUserProfile(null);
    localStorage.removeItem('verzing_session');
  };

  // --- FUNCIONES DEL CARRITO ---
  const addToCart = (product, selectedSize, applyCoupon = false) => {
    // Admin no puede usar el carrito
    if (userRole === 'admin') {
      alert('El administrador no puede agregar productos al carrito');
      return false;
    }
    
    if (!selectedSize) {
      alert('Por favor, selecciona una talla');
      return false;
    }

    // Permitir 1 producto sin registro, pero para más de 1 requiere login
    if (!currentUser && cart.length >= 1) {
      alert('🔐 Para añadir más productos necesitas registrarte.\n\nCrea una cuenta gratis y disfruta de todos los beneficios.');
      setIsLoginOpen(true);
      return false;
    }

    // Verificar si ya hay un producto con cupón en el carrito
    const cartHasCouponItem = cart.some(item => item.hasCouponApplied);
    
    // Solo aplicar cupón si: tiene cupón, no es promo, no hay otro item con cupón, y se pidió aplicar
    const isPromoProduct = product.isPromo && product.promoPrice;
    const shouldApplyCoupon = applyCoupon && userProfile?.hasCoupon && !isPromoProduct && !cartHasCouponItem;

    const cartItem = {
      ...product,
      selectedSize,
      addedAt: Date.now(),
      hasCouponApplied: shouldApplyCoupon
    };

    setCart(prev => {
      const updated = [...prev, cartItem];
      const cartKey = getCartKey(userUid);
      localStorage.setItem(cartKey, JSON.stringify(updated));
      return updated;
    });

    return true;
  };

  const removeFromCart = (index) => {
    setCart(prev => {
      const updated = prev.filter((_, i) => i !== index);
      const cartKey = getCartKey(userUid);
      localStorage.setItem(cartKey, JSON.stringify(updated));
      return updated;
    });
  };

  const clearCart = () => {
    setCart([]);
    const cartKey = getCartKey(userUid);
    localStorage.removeItem(cartKey);
  }; 

  // Catalog filtering is handled inside the new <CatalogSection /> component.

  // Barra de anuncios (configurable desde el admin). Se oculta al hacer scroll.
  const [showAnnouncementBar, setShowAnnouncementBar] = useState(true);
  const [hideAnnouncementOnScroll, setHideAnnouncementOnScroll] = useState(false);
  useEffect(() => {
    const handleScroll = () => setHideAnnouncementOnScroll(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  const announcementVisible = showAnnouncementBar && announcementConfig?.enabled !== false && !hideAnnouncementOnScroll;

  // Navegación entre secciones
  const navigate = (tab) => {
    setActiveTab(tab);
    if (tab === 'shop') {
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 30);
    } else {
      window.scrollTo({ top: 0 });
    }
  };
  const goToCatalog = () => {
    setActiveTab('shop');
    setTimeout(() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' }), 40);
  };
  const openSearch = () => {
    setActiveTab('shop');
    setSearchSignal((n) => n + 1);
  };

  // Si el admin sale de su sesión, volver a la tienda
  useEffect(() => {
    if (activeTab === 'admin' && userRole !== 'admin') setActiveTab('shop');
  }, [activeTab, userRole]);

  // Link directo a un producto: verzing.co/?p=ID (para compartir por WhatsApp/Instagram)
  const deepLinkHandled = useRef(false);
  useEffect(() => {
    if (deepLinkHandled.current || isLoading || !products.length) return;
    deepLinkHandled.current = true;
    const id = new URLSearchParams(window.location.search).get('p');
    const found = id && products.find((p) => String(p.id) === id);
    if (found) setSelectedProduct(found);
  }, [isLoading, products]);

  const openProduct = (p) => {
    setSelectedProduct(p);
    try { window.history.replaceState(null, '', `?p=${encodeURIComponent(p.id)}`); } catch { /* */ }
  };
  const closeProduct = useCallback(() => {
    setSelectedProduct(null);
    try { window.history.replaceState(null, '', window.location.pathname); } catch { /* */ }
  }, []);

  const liveCart = useMemo(() => cart.map((item) => {
    const live = products.find((p) => String(p.id) === String(item.id));
    if (!live) return isLoading ? item : { ...item, unavailable: true };
    return { ...live, selectedSize: item.selectedSize, addedAt: item.addedAt, hasCouponApplied: item.hasCouponApplied };
  }), [cart, products, isLoading]);

  const brandList = useMemo(() => {
    const set = new Set(products.map((p) => String(p.brand || '').trim()).filter(Boolean));
    return [...set];
  }, [products]);

  return (
    <div className={`min-h-screen relative ${introDone ? '' : 'pre-intro'}`}>
      <IntroSplash onDone={() => setIntroDone(true)} />

      {/* Barra de anuncios */}
      {announcementVisible && (
        <div
          className="fixed top-0 inset-x-0 z-[110] h-8 overflow-hidden flex items-center"
          style={{ backgroundColor: announcementConfig?.bgColor || '#E46824' }}
        >
          <div className="flex-1 overflow-hidden">
            <div className="flex w-max animate-marquee whitespace-nowrap">
              {[0, 1, 2, 3].map((k) => (
                <span key={k} className="mx-10 text-xs font-semibold" style={{ color: announcementConfig?.textColor || '#ffffff' }} aria-hidden={k > 0}>
                  {announcementConfig?.text || '🎁 15% OFF en tu primera compra'}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => setShowAnnouncementBar(false)}
            className="w-8 h-8 flex items-center justify-center shrink-0"
            style={{ color: announcementConfig?.textColor || '#ffffff' }}
            aria-label="Cerrar anuncio"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <Navbar
        cartCount={cart.length}
        activeTab={activeTab}
        onNavigate={navigate}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={openSearch}
        currentUser={currentUser}
        userRole={userRole}
        onOpenLogin={() => setIsLoginOpen(true)}
        onLogout={handleLogout}
        onOpenProfile={() => setIsProfileOpen(true)}
        userProfile={userProfile}
        topOffset={announcementVisible ? 32 : 0}
      />

      <main className="pb-16 md:pb-0">
        {activeTab === 'shop' && (
          <>
            <Hero cmsTextos={cmsTextos} heroImage={heroImage} brands={brandList} onShop={goToCatalog} />
            <PromoStrip products={products} onOpenProduct={openProduct} />
            <Catalog products={products} isLoading={isLoading} onOpenProduct={openProduct} searchFocusSignal={searchSignal} />
          </>
        )}

        {activeTab === 'admin' && userRole === 'admin' && (
          <div className="paper pt-20 md:pt-24 min-h-screen">
            <AdminPanel products={products} setProducts={setProducts} onNotify={(msg) => handleNotify(msg)} createProduct={createProduct} updateProduct={updateProduct} deleteProduct={deleteProduct} usingFirestore={usingFirestore} migrateProductsToFirestore={migrateProductsToFirestore} cmsTextos={cmsTextos} setCmsTextos={setCmsTextos} heroImage={heroImage} setHeroImage={setHeroImage} handleUpdateHero={handleUpdateHero} announcementConfig={announcementConfig} setAnnouncementConfig={setAnnouncementConfig} isLoadingHero={isLoadingHero} />
          </div>
        )}

        {activeTab === 'about' && (
          <div className="paper pt-16 md:pt-20">
            <AboutUs cmsTextos={cmsTextos} />
          </div>
        )}

        {activeTab === 'sizes' && (
          <section className="paper pt-24 pb-20 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto text-left">
              <SizeGuide onBack={() => navigate('shop')} />
            </div>
          </section>
        )}
      </main>

      {activeTab !== 'admin' && <Footer onNavigate={navigate} />}

      {selectedProduct && (
        <ProductSheet
          key={selectedProduct.id}
          product={products.find((p) => String(p.id) === String(selectedProduct.id)) || selectedProduct}
          onClose={closeProduct}
          addToCart={addToCart}
          userProfile={userProfile}
          onUseCoupon={redeemCoupon}
          cart={cart}
          cmsTextos={cmsTextos}
          onOpenSizeGuide={() => { closeProduct(); navigate('sizes'); }}
        />
      )}

      {/* Modales heredados (fondo claro) */}
      <div className="text-neutral-900">
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cart={liveCart}
          removeFromCart={removeFromCart}
          clearCart={clearCart}
          currentUser={currentUser}
          userProfile={userProfile}
          onUseCoupon={redeemCoupon}
        />
        <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} onLogin={(user) => { handleLogin(user); setIsLoginOpen(false); }} />
        <UserProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          userProfile={userProfile}
          onUpdateProfile={updateUserProfile}
          onOpenSurvey={() => { setIsProfileOpen(false); setIsSurveyOpen(true); }}
        />
        <SurveyModal
          isOpen={isSurveyOpen}
          onClose={() => setIsSurveyOpen(false)}
          onComplete={completeSurvey}
          userProfile={userProfile}
        />
      </div>

      {notif && (
        <div role="status" className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[400] bg-white text-black px-5 py-3 rounded-full shadow-2xl text-sm font-semibold sheet-up">
          {notif}
        </div>
      )}
    </div>
  );
}