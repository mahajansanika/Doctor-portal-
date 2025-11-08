import { 
  createUserWithEmailAndPassword,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  updateProfile,
  type ConfirmationResult  
} from 'firebase/auth'

import { auth, db, storage } from './config'
import { doc, setDoc, Timestamp } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'

export interface DoctorSignupData {
  // Personal Information
  fullName: string
  email: string
  phone: string
  dateOfBirth: string
  gender: 'Male' | 'Female' | 'Other'
  
  // Professional Information
  medicalCouncilRegistration: string // Medical Council Registration Number
  medicalCouncilName: string // State Medical Council
  specialization: string
  qualification: string // MBBS, MD, etc.
  yearsOfExperience: number
  
  // Practice Information
  hospitalAffiliation?: string
  clinicName?: string
  clinicAddress?: string
  consultationFee?: number
  
  // Documents
  documents: {
    registrationCertificate?: File
    medicalDegree?: File
    idProof?: File
    photograph?: File
  }
  
  // Security
  pin: string // 4-digit PIN
}

export class DoctorAuthService {
  private recaptchaVerifier: RecaptchaVerifier | null = null
  private confirmationResult: ConfirmationResult | null = null

  // Initialize reCAPTCHA
  initRecaptcha(containerId: string) {
    if (this.recaptchaVerifier) {
      this.recaptchaVerifier.clear()
    }
    
    this.recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
      callback: () => {
        console.log('reCAPTCHA verified')
      }
    })
  }

  // Upload document to Firebase Storage
  async uploadDocument(file: File, doctorId: string, docType: string): Promise<string> {
    try {
      const storageRef = ref(storage, `doctors/${doctorId}/${docType}/${file.name}`)
      await uploadBytes(storageRef, file)
      const downloadURL = await getDownloadURL(storageRef)
      return downloadURL
    } catch (error: any) {
      console.error('Error uploading document:', error)
      throw new Error(`Failed to upload ${docType}`)
    }
  }

  // Complete Doctor Signup
  async signupDoctor(data: DoctorSignupData): Promise<string> {
    try {
      // Step 1: Create Firebase Auth user with email
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        `${data.phone}${data.pin}` // Temporary password
      )

      const user = userCredential.user

      // Step 2: Update display name
      await updateProfile(user, {
        displayName: data.fullName
      })

      // Step 3: Upload documents
      const documentURLs: any = {}
      
      if (data.documents.registrationCertificate) {
        documentURLs.registrationCertificate = await this.uploadDocument(
          data.documents.registrationCertificate,
          user.uid,
          'registration'
        )
      }

      if (data.documents.medicalDegree) {
        documentURLs.medicalDegree = await this.uploadDocument(
          data.documents.medicalDegree,
          user.uid,
          'degree'
        )
      }

      if (data.documents.idProof) {
        documentURLs.idProof = await this.uploadDocument(
          data.documents.idProof,
          user.uid,
          'idproof'
        )
      }

      if (data.documents.photograph) {
        documentURLs.photograph = await this.uploadDocument(
          data.documents.photograph,
          user.uid,
          'photo'
        )
      }

      // Step 4: Save doctor data to Firestore
      await setDoc(doc(db, 'doctors', user.uid), {
        // Personal Information
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        
        // Professional Information
        medicalCouncilRegistration: data.medicalCouncilRegistration,
        medicalCouncilName: data.medicalCouncilName,
        specialization: data.specialization,
        qualification: data.qualification,
        yearsOfExperience: data.yearsOfExperience,
        
        // Practice Information
        hospitalAffiliation: data.hospitalAffiliation || '',
        clinicName: data.clinicName || '',
        clinicAddress: data.clinicAddress || '',
        consultationFee: data.consultationFee || 0,
        
        // Documents
        documents: documentURLs,
        
        // Security
        pin: data.pin, // In production, hash this!
        
        // Status
        verified: false, // Admin needs to verify
        verificationStatus: 'pending',
        verificationNotes: '',
        
        // Metadata
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        
        // Stats
        totalPrescriptionsIssued: 0,
        totalConsultations: 0,
        rating: 0,
        reviewCount: 0
      })

      console.log('✅ Doctor signup successful:', user.uid)
      return user.uid

    } catch (error: any) {
      console.error('Error during doctor signup:', error)
      throw new Error(error.message || 'Signup failed')
    }
  }

  // Verify Phone Number with OTP
  async sendPhoneOTP(phoneNumber: string): Promise<void> {
    if (!this.recaptchaVerifier) {
      throw new Error('reCAPTCHA not initialized')
    }

    try {
      const formattedPhone = phoneNumber.startsWith('+') 
        ? phoneNumber 
        : `+91${phoneNumber.replace(/\s/g, '')}`
      
      this.confirmationResult = await signInWithPhoneNumber(
        auth,
        formattedPhone,
        this.recaptchaVerifier
      )
      
      console.log('OTP sent successfully')
    } catch (error: any) {
      console.error('Error sending OTP:', error)
      throw new Error(error.message || 'Failed to send OTP')
    }
  }

  async verifyPhoneOTP(otp: string): Promise<boolean> {
    if (!this.confirmationResult) {
      throw new Error('No OTP sent. Please request OTP first.')
    }

    try {
      await this.confirmationResult.confirm(otp)
      return true
    } catch (error: any) {
      console.error('Error verifying OTP:', error)
      throw new Error('Invalid OTP code')
    }
  }

  cleanup() {
    if (this.recaptchaVerifier) {
      this.recaptchaVerifier.clear()
    }
  }
}

export const doctorAuthService = new DoctorAuthService()
