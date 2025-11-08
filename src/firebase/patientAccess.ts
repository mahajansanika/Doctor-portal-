import { collection, addDoc, query, where, getDocs, updateDoc, doc, Timestamp, orderBy, limit } from 'firebase/firestore'
import { db } from './config'

export interface PatientData {
  uid: string;
  customId: string;
  name: string;
  age: number;
  phone: string;
  bloodGroup: string;
  workerId: string;
  allergies: string[];
  chronicDiseases: string[];
  address?: string;
  city?: string;
}

export interface GenerateOTPResult {
  success: boolean;
  message: string;
  debug_otp?: string;
}

export interface VerifyOTPResult {
  success: boolean;
  message: string;
  patientData: PatientData;
}

export class PatientAccessService {
  
  async requestPatientOTP(patientPhone: string): Promise<GenerateOTPResult> {
    try {
      const doctorId = localStorage.getItem('doctorId')
      
      if (!doctorId) {
        throw new Error('Not authenticated. Please login first.')
      }
      
      const otp = Math.floor(100000 + Math.random() * 900000).toString()
      const expiresAt = Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000))
      
      await addDoc(collection(db, 'patientOTPs'), {
        otp: otp,
        patientPhone: patientPhone,
        requestedByDoctor: doctorId,
        used: false,
        verified: false,
        attempts: 0,
        maxAttempts: 3,
        createdAt: Timestamp.now(),
        expiresAt: expiresAt,
      })
      
      console.log(`✅ OTP for ${patientPhone}: ${otp}`)
      
      return {
        success: true,
        message: 'OTP generated',
        debug_otp: otp,
      }
    } catch (error: any) {
      console.error('Error generating OTP:', error)
      throw new Error(error.message || 'Failed to generate OTP')
    }
  }
  
  async verifyPatientOTP(patientPhone: string, otp: string): Promise<VerifyOTPResult> {
    try {
      const q = query(
        collection(db, 'patientOTPs'),
        where('patientPhone', '==', patientPhone),
        where('used', '==', false),
        orderBy('createdAt', 'desc'),
        limit(1)
      )
      
      const querySnapshot = await getDocs(q)
      
      if (querySnapshot.empty) {
        throw new Error('No valid OTP found. Please request a new OTP.')
      }
      
      const otpDoc = querySnapshot.docs[0]
      const otpData = otpDoc.data()
      
      if (otpData.expiresAt.toDate() < new Date()) {
        throw new Error('OTP expired. Please request a new OTP.')
      }
      
      if (otpData.attempts >= otpData.maxAttempts) {
        throw new Error('Max attempts exceeded. Please request a new OTP.')
      }
      
      if (otpData.otp !== otp) {
        await updateDoc(doc(db, 'patientOTPs', otpDoc.id), {
          attempts: otpData.attempts + 1,
        })
        throw new Error(`Invalid OTP. ${otpData.maxAttempts - otpData.attempts - 1} attempts remaining.`)
      }
      
      await updateDoc(doc(db, 'patientOTPs', otpDoc.id), {
        used: true,
        verified: true,
        verifiedAt: Timestamp.now(),
      })
      
      const patientQuery = query(
        collection(db, 'users'),
        where('mobileNumber', '==', patientPhone),
        limit(1)
      )
      
      const patientSnapshot = await getDocs(patientQuery)
      
      if (patientSnapshot.empty) {
        throw new Error(`No user found with mobile number: ${patientPhone}`)
      }
      
      const mainUserDoc = patientSnapshot.docs[0]
      const mainUserData = mainUserDoc.data()
      
      console.log('✅ Main user found:', mainUserData.customId || mainUserDoc.id)
      
      return {
        success: true,
        message: 'Access granted',
        patientData: {
          uid: mainUserDoc.id,
          customId: mainUserData.customId || mainUserDoc.id,
          name: mainUserData.fullName || mainUserData.name || 'User',
          age: parseInt(mainUserData.age) || 0,
          phone: mainUserData.mobileNumber,
          bloodGroup: mainUserData.bloodGroup || 'Unknown',
          workerId: mainUserData.customId || mainUserDoc.id,
          allergies: Array.isArray(mainUserData.allergies) ? mainUserData.allergies : [],
          chronicDiseases: Array.isArray(mainUserData.medicalConditions) 
            ? mainUserData.medicalConditions 
            : [],
          address: mainUserData.address || '',
          city: mainUserData.city || '',
        },
      }
    } catch (error: any) {
      console.error('Error verifying OTP:', error)
      throw new Error(error.message || 'Invalid OTP')
    }
  }
  
  async getPatientPrescriptions(patientCustomId: string) {
    try {
      const q = query(
        collection(db, 'prescriptions'),
        where('patientCustomId', '==', patientCustomId),
        orderBy('createdAt', 'desc')
      )
      
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error: any) {
      console.error('Error fetching prescriptions:', error)
      throw new Error(error.message || 'Failed to fetch prescriptions')
    }
  }
  
  async getPatientConsultations(patientCustomId: string) {
    try {
      const q = query(
        collection(db, 'consultations'),
        where('patientCustomId', '==', patientCustomId),
        orderBy('createdAt', 'desc')
      )
      
      const snapshot = await getDocs(q)
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error: any) {
      console.error('Error fetching consultations:', error)
      return []
    }
  }
}

export const patientAccessService = new PatientAccessService()
