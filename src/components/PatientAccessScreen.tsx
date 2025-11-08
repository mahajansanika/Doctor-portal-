import { useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { patientAccessService } from '../firebase/patientAccess';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ArrowLeft, Phone, Shield, CheckCircle, Users, User } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

interface PatientAccessScreenProps {
  onBack: () => void;
  onAccessHistory: (patientData: any) => void;
  selectedLanguage: string;
  onLanguageSelect: () => void;
}

const translations = {
  English: {
    title: "Request Patient Access",
    subtitle: "Get patient consent to view medical records",
    phoneNumber: "Patient's Phone Number",
    phonePlaceholder: "7385772056",
    sendOTP: "Send OTP Request",
    otpSent: "OTP sent to patient",
    enterOTP: "Enter OTP received from patient",
    otpPlaceholder: "XXXXXX",
    accessHistory: "Verify & Access",
    consentNote: "Patient consent is required to access medical records",
    invalidOTP: "Invalid OTP. Please try again.",
    back: "Back",
    loading: "Loading...",
    selectMember: "Select Family Member",
    selectMemberSubtitle: "Choose patient to access",
    self: "Self"
  },
  Hindi: {
    title: "रोगी की पहुंच का अनुरोध",
    subtitle: "चिकित्सा रिकॉर्ड देखने के लिए रोगी की सहमति प्राप्त करें",
    phoneNumber: "रोगी का फोन नंबर",
    phonePlaceholder: "7385772056",
    sendOTP: "OTP अनुरोध भेजें",
    otpSent: "रोगी को OTP भेजा गया",
    enterOTP: "रोगी से प्राप्त OTP दर्ज करें",
    otpPlaceholder: "XXXXXX",
    accessHistory: "सत्यापित करें और एक्सेस करें",
    consentNote: "चिकित्सा रिकॉर्ड तक पहुंचने के लिए रोगी की सहमति आवश्यक है",
    invalidOTP: "अमान्य OTP। कृपया पुनः प्रयास करें।",
    back: "वापस",
    loading: "लोड हो रहा है...",
    selectMember: "परिवार के सदस्य का चयन करें",
    selectMemberSubtitle: "रोगी चुनें",
    self: "स्वयं"
  },
  Malayalam: {
    title: "രോഗിയുടെ ആക്സസ് അഭ്യർത്ഥന",
    subtitle: "മെഡിക്കൽ റെക്കോർഡുകൾ കാണാൻ രോഗിയുടെ സമ്മതം നേടുക",
    phoneNumber: "രോഗിയുടെ ഫോൺ നമ്പർ",
    phonePlaceholder: "7385772056",
    sendOTP: "OTP അഭ്യർത്ഥന അയയ്ക്കുക",
    otpSent: "രോഗിക്ക് OTP അയച്ചു",
    enterOTP: "രോഗിയിൽ നിന്ന് ലഭിച്ച OTP നൽകുക",
    otpPlaceholder: "XXXXXX",
    accessHistory: "പരിശോധിച്ച് ആക്സസ് ചെയ്യുക",
    consentNote: "മെഡിക്കൽ റെക്കോർഡുകൾ ആക്സസ് ചെയ്യാൻ രോഗിയുടെ സമ്മതം ആവശ്യമാണ്",
    invalidOTP: "അസാധുവായ OTP. ദയവായി വീണ്ടും ശ്രമിക്കുക.",
    back: "തിരികെ",
    loading: "ലോഡ് ചെയ്യുന്നു...",
    selectMember: "കുടുംബാംഗത്തെ തിരഞ്ഞെടുക്കുക",
    selectMemberSubtitle: "രോഗി തിരഞ്ഞെടുക്കുക",
    self: "സ്വയം"
  }
};

export function PatientAccessScreen({ 
  onBack, 
  onAccessHistory, 
  selectedLanguage, 
  onLanguageSelect 
}: PatientAccessScreenProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [debugOTP, setDebugOTP] = useState('');
  
  const [showFamilySelection, setShowFamilySelection] = useState(false);
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [mainUserData, setMainUserData] = useState<any>(null);
  
  const t = translations[selectedLanguage as keyof typeof translations];

  const calculateAge = (dob: string) => {
    if (!dob) return 0;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleSendOTP = async () => {
    if (!phoneNumber) return;
    
    try {
      setLoading(true);
      setError('');
      
      const result = await patientAccessService.requestPatientOTP(phoneNumber);
      
      setOtpSent(true);
      setDebugOTP(result.debug_otp || '');
      console.log('✅ OTP sent. Debug OTP:', result.debug_otp);
      
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) return;
    
    try {
      setLoading(true);
      setError('');
      
      const result = await patientAccessService.verifyPatientOTP(phoneNumber, otp);
      
      if (result && result.patientData) {
        setMainUserData(result.patientData);
        
        try {
          const familyRef = collection(db, 'users', result.patientData.uid, 'familyMembers');
          const familySnapshot = await getDocs(familyRef);
          
          if (!familySnapshot.empty) {
            const members = familySnapshot.docs.map(doc => {
              const data = doc.data();
              return {
                id: doc.id,
                customId: data.customId,
                name: data.fullName || data.name || 'Unknown',
                age: data.age || calculateAge(data.dateOfBirth),
                gender: data.gender || '',
                bloodGroup: data.bloodGroup || '',
                relation: data.relation || 'Family Member',
                allergies: data.allergies || [],
                medicalConditions: data.medicalConditions || [],
                isFamilyMember: true
              };
            });
            
            setFamilyMembers(members);
            setShowFamilySelection(true);
            console.log('✅ Found', members.length, 'family members');
          } else {
            saveAndProceed(result.patientData);
          }
        } catch (familyErr) {
          console.log('No family members found, using main user');
          saveAndProceed(result.patientData);
        }
      }
    } catch (err: any) {
      setError(err.message || t.invalidOTP);
    } finally {
      setLoading(false);
    }
  };

  const saveAndProceed = (patientData: any) => {
    localStorage.setItem('currentPatient', JSON.stringify(patientData));
    console.log('✅ Patient access granted:', patientData.name, '| CustomId:', patientData.customId);
    onAccessHistory(patientData);
  };

  const handleSelectMember = (member: any) => {
    const selectedPatient = {
      customId: member.customId,
      uid: mainUserData.uid,
      mainUserId: mainUserData.uid,
      mainUserCustomId: mainUserData.customId,
      name: member.name,
      age: member.age,
      gender: member.gender,
      phone: phoneNumber,
      bloodGroup: member.bloodGroup || mainUserData.bloodGroup,
      allergies: member.allergies || [],
      chronicDiseases: member.medicalConditions || [],
      relation: member.relation,
      isFamilyMember: member.isFamilyMember || false
    };
    
    console.log('✅ Selected:', selectedPatient.name, '| CustomId:', selectedPatient.customId);
    saveAndProceed(selectedPatient);
  };

  if (showFamilySelection) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="sm" onClick={() => setShowFamilySelection(false)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1">
              <h1 className="text-xl font-bold">{t.selectMember}</h1>
              <p className="text-sm text-gray-600">{t.selectMemberSubtitle}</p>
            </div>
          </div>

          <div className="space-y-3">
            <Card 
              className="cursor-pointer hover:border-blue-500 hover:shadow-lg transition-all"
              onClick={() => handleSelectMember({
                ...mainUserData,
                customId: mainUserData.customId,
                name: mainUserData.name,
                relation: t.self,
                isFamilyMember: false
              })}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">{mainUserData.name}</p>
                      <p className="text-sm text-gray-600">
                        {t.self} • {mainUserData.age} years • {mainUserData.bloodGroup}
                      </p>
                      <p className="text-xs text-gray-500">ID: {mainUserData.customId}</p>
                    </div>
                  </div>
                  <Button size="sm">Select</Button>
                </div>
              </CardContent>
            </Card>

            {familyMembers.map((member) => (
              <Card 
                key={member.id}
                className="cursor-pointer hover:border-blue-500 hover:shadow-lg transition-all"
                onClick={() => handleSelectMember(member)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-green-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-lg">{member.name}</p>
                        <p className="text-sm text-gray-600">
                          {member.relation} • {member.age} years
                          {member.bloodGroup && ` • ${member.bloodGroup}`}
                        </p>
                        <p className="text-xs text-gray-500">ID: {member.customId}</p>
                      </div>
                    </div>
                    <Button size="sm">Select</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-md mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{t.title}</h1>
            <p className="text-sm text-gray-600">{t.subtitle}</p>
          </div>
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
                className="min-w-[60px] text-xs"
              >
                {lang}
              </Button>
            );
          })}
        </div>

        <div className="space-y-6">
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>{t.consentNote}</AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="w-5 h-5" />
                {!otpSent ? t.phoneNumber : t.enterOTP}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!otpSent ? (
                <>
                  <Input
                    placeholder={t.phonePlaceholder}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    maxLength={15}
                    disabled={loading}
                  />
                  <Button 
                    onClick={handleSendOTP} 
                    className="w-full"
                    disabled={!phoneNumber || loading}
                  >
                    {loading ? t.loading : t.sendOTP}
                  </Button>
                </>
              ) : (
                <>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-800">{t.otpSent}</span>
                  </div>
                  
                  {debugOTP && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-yellow-800 text-sm">
                        <strong>Debug OTP:</strong> {debugOTP}
                      </p>
                    </div>
                  )}
                  
                  <div>
                    <label className="block mb-2 text-sm font-medium">{t.enterOTP}</label>
                    <Input
                      placeholder={t.otpPlaceholder}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      maxLength={6}
                      disabled={loading}
                    />
                  </div>

                  {error && (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertDescription className="text-red-800">{error}</AlertDescription>
                    </Alert>
                  )}

                  <Button 
                    onClick={handleVerifyOTP} 
                    className="w-full"
                    disabled={otp.length !== 6 || loading}
                  >
                    {loading ? t.loading : t.accessHistory}
                  </Button>

                  <Button 
                    onClick={() => {
                      setOtpSent(false);
                      setOtp('');
                      setError('');
                    }} 
                    variant="outline" 
                    className="w-full"
                  >
                    {t.back}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
