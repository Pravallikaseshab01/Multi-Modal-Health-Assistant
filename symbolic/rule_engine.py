
class RuleEngine:
    def __init__(self):
        pass

    def apply_rules(self, prediction_prob, vitals_dict, clinical_notes):
        """
        Applies deterministic rules to adjust or explain the prediction.
        
        Args:
            prediction_prob (float): Probability of cancer/high risk from the neural model.
            vitals_dict (dict): Dictionary of patient vitals (e.g., {'age': 65, 'tumor_size': 2.5}).
            clinical_notes (str): Raw clinical text.

        Returns:
            dict: {
                "final_prediction": str,
                "confidence": float,
                "explanation": list of str,
                "recommendations": list of str
            }
        """
        reasons = []
        recommendations = []
        risk_score = prediction_prob
        
        # Rule 1: High Age Risk
        if vitals_dict.get('age', 0) > 70:
            reasons.append("Patient age > 70 increases risk factor.")
            risk_score += 0.1 # Symbolic boost
            
        # Rule 2: Hypertension
        if vitals_dict.get('bp_sys', 0) > 140:
            reasons.append("Hypertension detected (Systolic BP > 140).")
            risk_score += 0.05
            
        # Rule 3: Text Keyword "Metastasis"
        if "metastasis" in clinical_notes.lower():
            reasons.append("Keyword 'metastasis' found in clinical notes. High operational risk.")
            risk_score = max(risk_score, 0.95) # Override
            
        # Rule 4: Text Keyword "Benign"
        if "benign" in clinical_notes.lower() and "malignant" not in clinical_notes.lower():
             reasons.append("Keyword 'benign' found. Lowering risk.")
             risk_score -= 0.3

        # Clamp score
        risk_score = min(max(risk_score, 0.0), 1.0)
        
        # Recommendations Logic
        if risk_score > 0.5:
            recommendations.append("Schedule an Oncologist Consultation immediately.")
            recommendations.append("Recommended Diagnostic: PET/CT Scan or Biopsy.")
        else:
            recommendations.append("Continue regular annual check-ups.")
            
        if vitals_dict.get('age', 0) > 50:
            recommendations.append("Monitor blood pressure and heart rate weekly.")
            
        if "metastasis" in clinical_notes.lower():
            recommendations.append("Urgent: Multi-disciplinary team review required.")

        prediction_label = "High Risk / Positive" if risk_score > 0.5 else "Low Risk / Negative"
        
        return {
            "final_prediction": prediction_label,
            "risk_score": risk_score,
            "explanation": reasons,
            "recommendations": recommendations
        }
