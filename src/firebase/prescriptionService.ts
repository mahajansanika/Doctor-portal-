import { collection, addDoc, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore'
import { db, auth } from './config'

export interface Medicine {
  medicineName: string
  dosage: string
  frequency: string
  duration: string
  instructions?: string
}

export interface PrescriptionData {
  patientUID: string
  patientName: string
  diagnosis: string
  medicines: Medicine[]
  vitals?: {
    bloodPressure?: string
    temperature?: number
    pulse?: number
  }
  notes?: string
  followUp?: string
}

export class PrescriptionService {
  
  // Create new prescription
  async createPrescription(data: PrescriptionData) {
    try {
      const currentUser = auth.currentUser
      
      // For testing: Use dummy doctor ID if not authenticated
      const doctorUID = currentUser?.uid || 'test-doctor-123'
      
      // Get doctor's name from Firestore
      let doctorName = 'Dr. Unknown'
      
      if (currentUser) {
        const doctorQuery = query(
          collection(db, 'doctors'),
          where('__name__', '==', currentUser.uid)
        )
        const doctorSnapshot = await getDocs(doctorQuery)
        
        if (!doctorSnapshot.empty) {
          doctorName = doctorSnapshot.docs[0].data().fullName || doctorSnapshot.docs[0].data().name || 'Dr. Unknown'
        }
      }
      
      const prescriptionRef = await addDoc(collection(db, 'prescriptions'), {
        ...data,
        doctorUID: doctorUID,
        doctorName: doctorName,
        createdAt: Timestamp.now(),
        status: 'Active',
      })
      
      // Create notification for patient
      await addDoc(collection(db, 'notifications'), {
        recipientUID: data.patientUID,
        type: 'New Prescription',
        title: 'New Prescription Available',
        message: `${doctorName} has issued a new prescription`,
        prescriptionId: prescriptionRef.id,
        read: false,
        createdAt: Timestamp.now(),
      })
      
      console.log('✅ Prescription created:', prescriptionRef.id)
      return prescriptionRef.id
      
    } catch (error: any) {
      console.error('Error creating prescription:', error)
      throw new Error(error.message || 'Failed to create prescription')
    }
  }
  
  // Get prescriptions for a patient
  async getPatientPrescriptions(patientUID: string) {
    try {
      const q = query(
        collection(db, 'prescriptions'),
        where('patientUID', '==', patientUID),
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
  
  // Get prescriptions by doctor
  async getDoctorPrescriptions(doctorUID: string) {
    try {
      const q = query(
        collection(db, 'prescriptions'),
        where('doctorUID', '==', doctorUID),
        orderBy('createdAt', 'desc')
      )
      
      const snapshot = await getDocs(q)
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
    } catch (error: any) {
      console.error('Error fetching doctor prescriptions:', error)
      throw new Error(error.message || 'Failed to fetch prescriptions')
    }
  }
}

export const prescriptionService = new PrescriptionService()
