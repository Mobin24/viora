// Sample FHIR R4 export: one patient's record as a "collection" Bundle.
// It shows the shape of the data. It is not validated against, or connected
// to, any national server.
import { getDoctor, getFacility, isSelfAdded, recordTitle, recordsOf } from './selectors.js'
import { LAB_TESTS } from '../data/catalog.js'

const ref = (type, id) => ({ reference: `${type}/${id}` })
const text = (v) => ({ text: typeof v === 'string' ? v : v?.en || '' })

export function toFhirBundle(db, patient, now) {
  const subject = ref('Patient', patient.id)
  const out = new Map()
  const add = (r) => out.set(`${r.resourceType}/${r.id}`, r)
  const who = (r) => {
    if (r.doctorId) {
      const d = getDoctor(db, r.doctorId)
      add({ resourceType: 'Practitioner', id: d.id, identifier: [{ system: 'urn:viora:bmdc', value: d.bmdc }], name: [{ text: d.name.en }] })
      return ref('Practitioner', d.id)
    }
    return r.ext?.name ? { display: typeof r.ext.name === 'string' ? r.ext.name : r.ext.name.en } : undefined
  }
  const org = (r) => {
    const f = r.facilityId && getFacility(db, r.facilityId)
    if (!f) return undefined
    add({ resourceType: 'Organization', id: f.id, name: f.name.en })
    return ref('Organization', f.id)
  }

  add({
    resourceType: 'Patient', id: patient.id, identifier: [{ system: 'urn:viora:health-id', value: patient.id }], name: [{ text: patient.name.en }],
    gender: patient.sex === 'M' ? 'male' : 'female', birthDate: patient.dob, telecom: patient.phone ? [{ system: 'phone', value: patient.phone }] : undefined,
  })
  for (const a of patient.allergies) {
    add({
      resourceType: 'AllergyIntolerance', id: `${patient.id}-${a.id}`, patient: subject, code: text(a.substance), recordedDate: a.since,
      clinicalStatus: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical', code: 'active' }] },
      reaction: [{ manifestation: [text(a.reaction)] }],
    })
  }
  for (const c of patient.conditions) {
    add({
      resourceType: 'Condition', id: `${patient.id}-${c.id}`, subject, code: text(c.name), recordedDate: c.since,
      clinicalStatus: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: c.status === 'active' ? 'active' : 'resolved' }] },
    })
  }
  for (const r of recordsOf(db, patient.id)) {
    const performer = who(r)
    const custodian = org(r)
    ;(r.meds || []).forEach((m, i) => add({
      resourceType: 'MedicationRequest', id: `${r.id}-m${i + 1}`, status: m.ongoing ? 'active' : 'completed', intent: 'order', subject, authoredOn: r.date,
      requester: performer, reportedBoolean: isSelfAdded(r), medicationCodeableConcept: text(`${m.drug} ${m.strength || ''}`.trim()),
      dosageInstruction: [{ text: `${m.dose} ${m.timing || ''}${m.days ? ` for ${m.days} days` : ''}`.trim() }],
    }))
    if (r.type === 'lab') {
      const results = []
      for (const panel of r.panels) {
        for (const p of LAB_TESTS[panel.test]?.params || []) {
          const v = panel.results[p.key]
          if (v === undefined) continue
          const id = `${r.id}-${p.key.replace(/_/g, '-')}`
          add({ resourceType: 'Observation', id, status: 'final', subject, effectiveDateTime: r.date, code: text(p.name), ...(typeof v === 'number' ? { valueQuantity: { value: v, unit: p.unit || undefined } } : { valueString: String(v) }) })
          results.push(ref('Observation', id))
        }
      }
      add({ resourceType: 'DiagnosticReport', id: r.id, status: 'final', subject, effectiveDateTime: r.date, code: text(recordTitle(r)), performer: custodian ? [custodian] : undefined, result: results })
    }
    if (r.type === 'imaging') add({ resourceType: 'DiagnosticReport', id: r.id, status: 'final', subject, effectiveDateTime: r.date, code: text(recordTitle(r)), performer: custodian ? [custodian] : undefined, conclusion: r.impression?.en })
    if (r.type === 'vaccine') add({ resourceType: 'Immunization', id: r.id, status: 'completed', patient: subject, occurrenceDateTime: r.date, vaccineCode: text(r.vaccine) })
  }
  return { resourceType: 'Bundle', type: 'collection', timestamp: new Date(now).toISOString(), entry: [...out.values()].map((resource) => ({ fullUrl: `urn:viora:${resource.resourceType}/${resource.id}`, resource })) }
}

export function downloadJson(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/fhir+json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
