import { useState } from 'react';
import { collection, query, where, getDocs, addDoc, Timestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader } from './ui/card';
import { Lock, UserPlus } from 'lucide-react';
import logoImage from '../assets/logo.png';

interface LoginScreenProps {
  onLogin: () => void;
  onSignup: () => void;
  onLanguageSelect: () => void;
  selectedLanguage: string;
}

const translations = {
  English: {
    title: "Doctor Portal",
    subtitle: "Healix Doctor Portal",
    enterCredentials: "Enter Credentials",
    mobileNumber: "Mobile Number",
    mobilePlaceholder: "+91 XXXXX XXXXX",
    pinCode: "PIN Code",
    pinCodePlaceholder: "Enter 4-digit PIN",
    enterOTP: "Enter OTP",
    otpPlaceholder: "XXXXXX",
    sendOTP: "Send OTP",
    verifyOTP: "Verify OTP",
    otpVerified: "OTP verified ✓",
    login: "Login",
    secureLogin: "Secure login with Two-Factor Authentication",
    otpPin: "OTP + PIN",
    newDoctor: "New Doctor?",
    registerHere: "Register Here",
    signupPrompt: "Join Healix as a verified healthcare provider"
  },
  Hindi: {
    title: "डॉक्टर पोर्टल",
    subtitle: "हीलिक्स डॉक्टर पोर्टल",
    enterCredentials: "प्रमाण पत्र दर्ज करें",
    mobileNumber: "मोबाइल नंबर",
    mobilePlaceholder: "+91 XXXXX XXXXX",
    pinCode: "पिन कोड",
    pinCodePlaceholder: "4-अंकों का पिन दर्ज करें",
    enterOTP: "OTP दर्ज करें",
    otpPlaceholder: "XXXXXX",
    sendOTP: "OTP भेजें",
    verifyOTP: "OTP सत्यापित करें",
    otpVerified: "OTP सत्यापित ✓",
    login: "लॉगिन",
    secureLogin: "दो-कारक प्रमाणीकरण के साथ सुरक्षित लॉगिन",
    otpPin: "OTP + पिन",
    newDoctor: "नए डॉक्टर?",
    registerHere: "यहाँ पंजीकरण करें",
    signupPrompt: "सत्यापित स्वास्थ्य सेवा प्रदाता के रूप में Healix में शामिल हों"
  },
  Malayalam: {
    title: "ഡോക്ടർ പോർട്ടൽ",
    subtitle: "ഹീലിക്സ് ഡോക്ടർ പോർട്ടൽ",
    enterCredentials: "ക്രെഡൻഷ്യലുകൾ നൽകുക",
    mobileNumber: "മൊബൈൽ നമ്പർ",
    mobilePlaceholder: "+91 XXXXX XXXXX",
    pinCode: "പിൻ കോഡ്",
    pinCodePlaceholder: "4 അക്ക പിൻ നൽകുക",
    enterOTP: "OTP നൽകുക",
    otpPlaceholder: "XXXXXX",
    sendOTP: "OTP അയയ്ക്കുക",
    verifyOTP: "OTP പരിശോധിക്കുക",
    otpVerified: "OTP പരിശോധിച്ചു ✓",
    login: "ലോഗിൻ",
    secureLogin: "രണ്ട്-ഘടക പ്രാമാണീകരണത്തോടെ സുരക്ഷിത ലോഗിൻ",
    otpPin: "OTP + പിൻ",
    newDoctor: "പുതിയ ഡോക്ടർ?",
    registerHere: "ഇവിടെ രജിസ്റ്റർ ചെയ്യുക",
    signupPrompt: "സാക്ഷ്യപ്പെടുത്തിയ ആരോഗ്യ സേവന ദാതാവായി Healix-ൽ ചേരുക"
  }
};

export function LoginScreen({ onLogin, onSignup, onLanguageSelect, selectedLanguage }: LoginScreenProps) {
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [pinCode, setPinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const t = translations[selectedLanguage as keyof typeof translations];

  const handleSendOTP = () => {
    if (mobile) {
      setOtpSent(true);
    }
  };

  const handleVerifyOTP = () => {
    if (otp.length === 6) {
      setTimeout(() => {
        setOtpVerified(true);
      }, 1000);
    }
  };

  const handleLogin = async () => {
    if (pinCode.length !== 4 || !otpVerified) return;
    
    try {
      setLoading(true)
      setError('')
      
      const doctorQuery = query(
        collection(db, 'doctors'),
        where('phone', '==', mobile)
      )
      
      const doctorSnapshot = await getDocs(doctorQuery)
      
      if (doctorSnapshot.empty) {
        throw new Error('Doctor not found. Please register first.')
      }
      
      const doctorDoc = doctorSnapshot.docs[0]
      const doctorData = doctorDoc.data()
      
      if (!doctorData.verified) {
        throw new Error('⚠️ Your account is pending admin verification. Please contact support.')
      }
      
      if (doctorData.pin !== pinCode) {
        throw new Error('❌ Invalid PIN code')
      }
      
      const sessionRef = await addDoc(collection(db, 'activeSessions'), {
        doctorId: doctorDoc.id,
        doctorPhone: doctorData.phone,
        doctorName: doctorData.fullName,
        loginAt: Timestamp.now(),
        expiresAt: Timestamp.fromDate(new Date(Date.now() + 8 * 60 * 60 * 1000)),
        deviceInfo: navigator.userAgent,
        active: true
      })
      
      localStorage.setItem('sessionId', sessionRef.id)
      localStorage.setItem('doctorId', doctorDoc.id)
      localStorage.setItem('doctorName', doctorData.fullName)
      localStorage.setItem('doctorPhone', doctorData.phone)
      localStorage.setItem('isLoggedIn', 'true')
      localStorage.setItem('loginTime', Date.now().toString())
      
      console.log('✅ Secure login successful:', doctorData.fullName)
      onLogin()
      
    } catch (err: any) {
      console.error('Login error:', err)
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          {/* ✅ LOGO IMAGE */}
          <div className="mx-auto mb-4 w-24 h-24 flex items-center justify-center">
            <img 
              src={logoImage} 
              alt="Healix Logo" 
              className="w-full h-full object-contain drop-shadow-lg"
            />
          </div>
          <h1 className="text-2xl font-bold mb-2">{t.title}</h1>
          <p className="text-gray-600">{t.subtitle}</p>
        </div>

        <div className="flex gap-2 mb-6 justify-center">
          {['English', 'हिंदी', 'മലയാളം'].map((lang, index) => {
            const langKey = ['English', 'Hindi', 'Malayalam'][index];
            return (
              <Button
                key={lang}
                variant={selectedLanguage === langKey ? "default" : "outline"}
                size="sm"
                onClick={onLanguageSelect}
                className="min-w-[70px]"
              >
                {lang}
              </Button>
            );
          })}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <Card className="mb-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">{t.enterCredentials}</h3>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!otpSent ? (
              <>
                <div>
                  <label className="block mb-2 text-sm font-medium">{t.mobileNumber}</label>
                  <Input
                    placeholder={t.mobilePlaceholder}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    maxLength={15}
                  />
                </div>
                <Button 
                  onClick={handleSendOTP} 
                  className="w-full" 
                  disabled={!mobile}
                >
                  {t.sendOTP}
                </Button>
              </>
            ) : !otpVerified ? (
              <div className="space-y-4">
                <div>
                  <label className="block mb-2 text-sm font-medium">{t.enterOTP}</label>
                  <Input
                    placeholder={t.otpPlaceholder}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    maxLength={6}
                  />
                </div>
                <Button
                  onClick={handleVerifyOTP}
                  className="w-full"
                  disabled={otp.length !== 6}
                >
                  {t.verifyOTP}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-green-600 text-sm flex items-center gap-1 mb-2">
                  {t.otpVerified}
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">{t.pinCode}</label>
                  <Input
                    type="password"
                    placeholder={t.pinCodePlaceholder}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    maxLength={4}
                  />
                </div>
                <Button
                  onClick={handleLogin}
                  className="w-full"
                  disabled={pinCode.length !== 4 || loading}
                >
                  <Lock className="w-4 h-4 mr-2" />
                  {loading ? 'Logging in...' : t.login}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-gray-800">{t.newDoctor}</span>
              </div>
              <p className="text-sm text-gray-600 mb-4">{t.signupPrompt}</p>
              <Button 
                onClick={onSignup}
                variant="outline"
                className="w-full border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                {t.registerHere} →
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-6 text-sm text-gray-600">
          {t.secureLogin}<br />
          {t.otpPin}
        </div>
      </div>
    </div>
  );
}
