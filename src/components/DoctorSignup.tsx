import { useState, useEffect } from 'react'
import { doctorAuthService, type DoctorSignupData } from '../firebase/doctorAuth'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { ArrowLeft, Upload, CheckCircle, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from './ui/alert'
import { collection, addDoc, query, where, getDocs, Timestamp } from 'firebase/firestore'
import { db } from '../firebase/config'


interface DoctorSignupProps {
  onBack: () => void
  onSignupSuccess: () => void
  selectedLanguage: string
}

const translations = {
  English: {
    title: "Doctor Registration",
    subtitle: "Join Healix",
    personalInfo: "Personal Information",
    professionalInfo: "Professional Information",
    practiceInfo: "Practice Information",
    documents: "Documents Upload",
    security: "Security & Verification",
    fullName: "Full Name",
    email: "Email Address",
    phone: "Phone Number",
    dob: "Date of Birth",
    gender: "Gender",
    male: "Male",
    female: "Female",
    other: "Other",
    mcr: "Medical Council Registration No.",
    mcrState: "State Medical Council",
    specialization: "Specialization",
    qualification: "Qualification (MBBS/MD/MS)",
    experience: "Years of Experience",
    hospital: "Hospital Affiliation (Optional)",
    clinic: "Clinic Name (Optional)",
    address: "Clinic Address",
    fee: "Consultation Fee (₹)",
    regCert: "Registration Certificate",
    degree: "Medical Degree Certificate",
    idProof: "Government ID Proof",
    photo: "Professional Photograph",
    pin: "Set 4-digit PIN",
    confirmPin: "Confirm PIN",
    phoneVerification: "Phone Verification",
    sendOTP: "Send OTP",
    enterOTP: "Enter OTP",
    verify: "Verify",
    verified: "Verified ✓",
    submit: "Submit Application",
    submitting: "Submitting...",
    note: "Your application will be reviewed within 24-48 hours",
    required: "* Required field",
    back: "Back",
    next: "Next",
    previous: "Previous"
  },
  Hindi: {
    title: "डॉक्टर पंजीकरण",
    subtitle: "Healix में शामिल हों",
    personalInfo: "व्यक्तिगत जानकारी",
    professionalInfo: "पेशेवर जानकारी",
    practiceInfo: "अभ्यास जानकारी",
    documents: "दस्तावेज़ अपलोड",
    security: "सुरक्षा और सत्यापन",
    fullName: "पूरा नाम",
    email: "ईमेल पता",
    phone: "फोन नंबर",
    dob: "जन्म की तारीख",
    gender: "लिंग",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    mcr: "मेडिकल काउंसिल पंजीकरण संख्या",
    mcrState: "राज्य चिकित्सा परिषद",
    specialization: "विशेषज्ञता",
    qualification: "योग्यता (MBBS/MD/MS)",
    experience: "अनुभव के वर्ष",
    hospital: "अस्पताल संबद्धता (वैकल्पिक)",
    clinic: "क्लिनिक का नाम (वैकल्पिक)",
    address: "क्लिनिक का पता",
    fee: "परामर्श शुल्क (₹)",
    regCert: "पंजीकरण प्रमाणपत्र",
    degree: "मेडिकल डिग्री प्रमाणपत्र",
    idProof: "सरकारी आईडी प्रमाण",
    photo: "व्यावसायिक तस्वीर",
    pin: "4-अंकीय PIN सेट करें",
    confirmPin: "PIN की पुष्टि करें",
    phoneVerification: "फोन सत्यापन",
    sendOTP: "OTP भेजें",
    enterOTP: "OTP दर्ज करें",
    verify: "सत्यापित करें",
    verified: "सत्यापित ✓",
    submit: "आवेदन जमा करें",
    submitting: "जमा हो रहा है...",
    note: "आपके आवेदन की 24-48 घंटों में समीक्षा की जाएगी",
    required: "* आवश्यक फ़ील्ड",
    back: "वापस",
    next: "अगला",
    previous: "पिछला"
  },
  Malayalam: {
    title: "ഡോക്ടർ രജിസ്ട്രേഷൻ",
    subtitle: "Healix-ൽ ചേരുക",
    personalInfo: "വ്യക്തിഗത വിവരങ്ങൾ",
    professionalInfo: "പ്രൊഫഷണൽ വിവരങ്ങൾ",
    practiceInfo: "പ്രാക്ടീസ് വിവരങ്ങൾ",
    documents: "ഡോക്യുമെന്റുകൾ അപ്‌ലോഡ് ചെയ്യുക",
    security: "സുരക്ഷയും പരിശോധനയും",
    fullName: "പൂർണ്ണ നാമം",
    email: "ഇമെയിൽ വിലാസം",
    phone: "ഫോൺ നമ്പർ",
    dob: "ജനനത്തീയതി",
    gender: "ലിംഗം",
    male: "പുരുഷൻ",
    female: "സ്ത്രീ",
    other: "മറ്റുള്ളവ",
    mcr: "മെഡിക്കൽ കൗൺസിൽ രജിസ്ട്രേഷൻ നമ്പർ",
    mcrState: "സംസ്ഥാന മെഡിക്കൽ കൗൺസിൽ",
    specialization: "സ്പെഷ്യലൈസേഷൻ",
    qualification: "യോഗ്യത (MBBS/MD/MS)",
    experience: "പരിചയ വർഷങ്ങൾ",
    hospital: "ആശുപത്രി അഫിലിയേഷൻ (ഓപ്ഷണൽ)",
    clinic: "ക്ലിനിക്ക് പേര് (ഓപ്ഷണൽ)",
    address: "ക്ലിനിക്ക് വിലാസം",
    fee: "കൺസൾട്ടേഷൻ ഫീസ് (₹)",
    regCert: "രജിസ്ട്രേഷൻ സർട്ടിഫിക്കറ്റ്",
    degree: "മെഡിക്കൽ ഡിഗ്രി സർട്ടിഫിക്കറ്റ്",
    idProof: "സർക്കാർ ഐഡി തെളിവ്",
    photo: "പ്രൊഫഷണൽ ഫോട്ടോഗ്രാഫ്",
    pin: "4-അക്ക PIN സെറ്റ് ചെയ്യുക",
    confirmPin: "PIN സ്ഥിരീകരിക്കുക",
    phoneVerification: "ഫോൺ പരിശോധന",
    sendOTP: "OTP അയയ്ക്കുക",
    enterOTP: "OTP നൽകുക",
    verify: "പരിശോധിക്കുക",
    verified: "പരിശോധിച്ചു ✓",
    submit: "അപേക്ഷ സമർപ്പിക്കുക",
    submitting: "സമർപ്പിക്കുന്നു...",
    note: "നിങ്ങളുടെ അപേക്ഷ 24-48 മണിക്കൂറിനുള്ളിൽ അവലോകനം ചെയ്യപ്പെടും",
    required: "* ആവശ്യമായ ഫീൽഡ്",
    back: "തിരികെ",
    next: "അടുത്തത്",
    previous: "മുമ്പത്തെ"
  }
}

export function DoctorSignup({ onBack, onSignupSuccess, selectedLanguage }: DoctorSignupProps) {
  const t = translations[selectedLanguage as keyof typeof translations]
  
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [phoneVerified, setPhoneVerified] = useState(false)

  // Form data
  const [formData, setFormData] = useState<Partial<DoctorSignupData>>({
    gender: 'Male',
    documents: {}
  })

  const [otp, setOtp] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')

  // Temporarily disabled - reCAPTCHA causing issues
// useEffect(() => {
//   doctorAuthService.initRecaptcha('recaptcha-container')
//   return () => doctorAuthService.cleanup()
// }, [])


  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleFileUpload = (field: string, file: File | null) => {
    if (!file) return
    setFormData(prev => ({
      ...prev,
      documents: { ...prev.documents, [field]: file }
    }))
  }

const handleSendOTP = async () => {
  if (!formData.phone) return
  try {
    setLoading(true)
    setError('')
    
    // Mock OTP for testing (no Firebase reCAPTCHA)
    const mockOTP = '123456'
    console.log('📱 Mock OTP sent:', mockOTP)
    alert(`OTP sent to ${formData.phone}: ${mockOTP}`)
    
  } catch (err: any) {
    setError(err.message)
  } finally {
    setLoading(false)
  }
}


  const handleVerifyOTP = async () => {
  try {
    setLoading(true)
    setError('')
    
    // Mock verification
    if (otp === '123456') {
      setPhoneVerified(true)
      alert('✅ Phone verified!')
    } else {
      throw new Error('Invalid OTP. Use: 123456')
    }
    
  } catch (err: any) {
    setError(err.message)
  } finally {
    setLoading(false)
  }
}

const handleSubmit = async () => {
  // Validation
  if (!formData.fullName || !formData.email || !formData.phone) {
    setError('Please fill all required fields')
    return
  }

  if (!formData.medicalCouncilRegistration || !formData.specialization) {
    setError('Professional information is required')
    return
  }

  if (formData.pin !== pinConfirm) {
    setError('PINs do not match')
    return
  }

  if (!phoneVerified) {
    setError('Please verify your phone number')
    return
  }

  try {
    setLoading(true)
    setError('')
    
    // Check if doctor with this phone already exists
    const existingDoctorQuery = query(
      collection(db, 'doctors'),
      where('phone', '==', formData.phone)
    )
    const existingDoctorSnapshot = await getDocs(existingDoctorQuery)
    
    if (!existingDoctorSnapshot.empty) {
      throw new Error('A doctor with this phone number already exists')
    }
    
    // Save to Firestore 'doctors' collection (NO AUTH REQUIRED for signup)
    const doctorRef = await addDoc(collection(db, 'doctors'), {
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      dateOfBirth: formData.dateOfBirth || '',
      gender: formData.gender,
      medicalCouncilRegistration: formData.medicalCouncilRegistration,
      medicalCouncilName: formData.medicalCouncilName || '',
      specialization: formData.specialization,
      qualification: formData.qualification || '',
      yearsOfExperience: formData.yearsOfExperience || 0,
      pin: formData.pin, // In production, hash this!
      
      // Security: These fields are enforced by Firestore rules
      verified: false, // Must be false (rule enforces this)
      verificationStatus: 'pending', // Must be pending (rule enforces this)
      
      createdAt: Timestamp.now(),
      totalPrescriptionsIssued: 0,
      
      // Optional fields
      hospitalAffiliation: formData.hospitalAffiliation || '',
      clinicName: formData.clinicName || '',
      clinicAddress: formData.clinicAddress || '',
      consultationFee: formData.consultationFee || 0
    })
    
    console.log('✅ Doctor registered with ID:', doctorRef.id)
    alert(`✅ Application submitted successfully!

Your registration is pending verification.

Application ID: ${doctorRef.id}

You will be able to login once an admin verifies your credentials.`)
    
    onSignupSuccess()
    
  } catch (err: any) {
    console.error('Signup error:', err)
    setError(err.message || 'Failed to create account. Please try again.')
  } finally {
    setLoading(false)
  }
}



  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
   
      
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{t.title}</h1>
            <p className="text-sm text-gray-600">{t.subtitle}</p>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="flex justify-center mb-6">
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`w-3 h-3 rounded-full ${
                  s === step ? 'bg-blue-600' : s < step ? 'bg-blue-300' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}

        {/* Step 1: Personal Information */}
        {step === 1 && (
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{t.personalInfo}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder={`${t.fullName} *`}
                value={formData.fullName || ''}
                onChange={(e) => updateField('fullName', e.target.value)}
              />
              <Input
                type="email"
                placeholder={`${t.email} *`}
                value={formData.email || ''}
                onChange={(e) => updateField('email', e.target.value)}
              />
              <Input
                placeholder={`${t.phone} *`}
                value={formData.phone || ''}
                onChange={(e) => updateField('phone', e.target.value)}
              />
              <Input
                type="date"
                placeholder={t.dob}
                value={formData.dateOfBirth || ''}
                onChange={(e) => updateField('dateOfBirth', e.target.value)}
              />
              <select
                className="w-full p-2 border rounded-md"
                value={formData.gender}
                onChange={(e) => updateField('gender', e.target.value)}
              >
                <option value="Male">{t.male}</option>
                <option value="Female">{t.female}</option>
                <option value="Other">{t.other}</option>
              </select>
              <Button onClick={() => setStep(2)} className="w-full">
                {t.next} →
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Professional Information */}
        {step === 2 && (
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{t.professionalInfo}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder={`${t.mcr} *`}
                value={formData.medicalCouncilRegistration || ''}
                onChange={(e) => updateField('medicalCouncilRegistration', e.target.value)}
              />
              <Input
                placeholder={`${t.mcrState} *`}
                value={formData.medicalCouncilName || ''}
                onChange={(e) => updateField('medicalCouncilName', e.target.value)}
              />
              <Input
                placeholder={`${t.specialization} *`}
                value={formData.specialization || ''}
                onChange={(e) => updateField('specialization', e.target.value)}
              />
              <Input
                placeholder={`${t.qualification} *`}
                value={formData.qualification || ''}
                onChange={(e) => updateField('qualification', e.target.value)}
              />
              <Input
                type="number"
                placeholder={t.experience}
                value={formData.yearsOfExperience || ''}
                onChange={(e) => updateField('yearsOfExperience', Number(e.target.value))}
              />
              <div className="flex gap-2">
                <Button onClick={() => setStep(1)} variant="outline" className="flex-1">
                  ← {t.back}
                </Button>
                <Button onClick={() => setStep(3)} className="flex-1">
                  {t.next} →
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Documents Upload */}
        {step === 3 && (
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{t.documents}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block mb-2 text-sm font-medium">{t.regCert} *</label>
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('registrationCertificate', e.target.files?.[0] || null)}
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium">{t.degree} *</label>
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('medicalDegree', e.target.files?.[0] || null)}
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium">{t.idProof} *</label>
                <Input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('idProof', e.target.files?.[0] || null)}
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium">{t.photo}</label>
                <Input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('photograph', e.target.files?.[0] || null)}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(2)} variant="outline" className="flex-1">
                  ← {t.back}
                </Button>
                <Button onClick={() => setStep(4)} className="flex-1">
                  {t.next} →
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Security & Verification */}
        {step === 4 && (
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>{t.security}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Phone Verification */}
              <div className="border-b pb-4">
                <h3 className="font-medium mb-2">{t.phoneVerification}</h3>
                {!phoneVerified ? (
                  <>
                    <div className="flex gap-2 mb-2">
                      <Input
                        placeholder={t.phone}
                        value={formData.phone || ''}
                        disabled
                      />
                      <Button onClick={handleSendOTP} disabled={loading}>
                        {t.sendOTP}
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder={t.enterOTP}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        maxLength={6}
                      />
                      <Button onClick={handleVerifyOTP} disabled={loading}>
                        {t.verify}
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span>{t.verified}</span>
                  </div>
                )}
              </div>

              {/* PIN Setup */}
              <div>
                <h3 className="font-medium mb-2">PIN Setup</h3>
                <Input
                  type="password"
                  placeholder={t.pin}
                  value={formData.pin || ''}
                  onChange={(e) => updateField('pin', e.target.value)}
                  maxLength={4}
                />
                <Input
                  type="password"
                  placeholder={t.confirmPin}
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value)}
                  maxLength={4}
                  className="mt-2"
                />
              </div>

              <Alert>
                <AlertDescription>{t.note}</AlertDescription>
              </Alert>

              <div className="flex gap-2">
                <Button onClick={() => setStep(3)} variant="outline" className="flex-1">
                  ← {t.back}
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={loading || !phoneVerified}
                  className="flex-1"
                >
                  {loading ? t.submitting : t.submit}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
