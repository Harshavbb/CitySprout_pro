import { useEffect, useState } from "react";
import {
  Box, Button, Typography, Select, MenuItem, CircularProgress, Container,
  FormControl, InputLabel, Chip, TextField, Alert, Divider
} from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import axios from "axios";
import API_URL from "./config/api";

const SpaceAnalysis = () => {
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [sunlight, setSunlight] = useState("6");
  const [waterAvailability, setWaterAvailability] = useState("reliable");
  const [availableArea, setAvailableArea] = useState("50");
  const [maintenance, setMaintenance] = useState("low");
  const [season, setSeason] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const userId = localStorage.getItem("userId");

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setAnalysisResult(null);
    setError("");
  };

  const handleAnalyzeSpace = async () => {
    if (!userId) {
      setError("Please log in before analyzing your growing space.");
      return;
    }
    if (!image) {
      setError("Please upload an image of your growing space.");
      return;
    }
    if (sunlight === "" || Number(sunlight) < 0 || Number(sunlight) > 24) {
      setError("Enter sunlight exposure between 0 and 24 hours.");
      return;
    }
    if (!availableArea || Number(availableArea) <= 0) {
      setError("Enter the available area in square feet.");
      return;
    }

    const formData = new FormData();
    formData.append("file", image);
    formData.append("user_id", userId);
    formData.append("sunlight", sunlight);
    formData.append("water_availability", waterAvailability);
    formData.append("available_area", availableArea);
    formData.append("maintenance", maintenance);
    if (season) formData.append("season", season);

    try {
      setLoading(true);
      setError("");
      const response = await axios.post(
        \`\${API_URL}/api/farming/analyze\`,
        formData
      );
      setAnalysisResult(response.data);
    } catch (requestError) {
      console.error("Error analyzing space", requestError);
      setError(
        requestError.response?.data?.message ||
        "Unable to analyze your space right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectStyles = {
    borderRadius: "50px",
    backgroundColor: "#F6F7F2",
    "& .MuiOutlinedInput-notchedOutline": { borderColor: "#E5E8DF", transition: "all 0.3s ease" },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main" },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main", borderWidth: "1px" },
  };

  const vision = analysisResult?.vision;
  const recommendations = analysisResult?.recommendations;
  const crops = recommendations?.suitableCrops || [];

  return (
    <Box sx={{ minHeight: "85vh", py: { xs: 8, md: 10 }, backgroundColor: "background.default", position: "relative", overflow: "hidden" }}>
      <Box sx={{ position: "absolute", top: "-10%", left: "-10%", width: { xs: "300px", md: "600px" }, height: { xs: "300px", md: "600px" }, background: "radial-gradient(circle, rgba(131, 170, 70, 0.15) 0%, rgba(246,247,242,0) 70%)", zIndex: 0, pointerEvents: "none" }} />
      <Box sx={{ position: "absolute", bottom: "-10%", right: "-10%", width: { xs: "400px", md: "800px" }, height: { xs: "400px", md: "800px" }, background: "radial-gradient(circle, rgba(169, 197, 220, 0.15) 0%, rgba(246,247,242,0) 70%)", zIndex: 0, pointerEvents: "none" }} />

      <Container maxWidth="md" sx={{ position: "relative", zIndex: 1 }}>
        <Box sx={{ textAlign: "center", mb: 6 }}>
          <Typography variant="overline" sx={{ color: "secondary.main", fontWeight: 600, letterSpacing: "2px" }}>AI Assistant</Typography>
          <Typography variant="h2" sx={{ color: "text.primary", fontWeight: 500, letterSpacing: "-0.03em", mt: 1 }}>Space Analysis</Typography>
        </Box>

        <Box sx={{ backgroundColor: "#FFFFFF", borderRadius: "32px", border: "1px solid #E5E8DF", overflow: "hidden", display: "flex", flexDirection: { xs: "column", md: "row" }, boxShadow: "0 24px 48px rgba(0,0,0,0.03)" }}>
          <Box sx={{ flex: 1, p: { xs: 4, md: 6 }, borderRight: { xs: "none", md: "1px solid #E5E8DF" } }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 4, color: "text.primary" }}>Configure Parameters</Typography>

            <Box component="label" sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", height: "140px", border: "2px dashed #E5E8DF", borderRadius: "20px", backgroundColor: "#F6F7F2", cursor: "pointer", transition: "all 0.3s ease", mb: 4, "&:hover": { borderColor: "primary.main", backgroundColor: "#F0F2EB" } }}>
              <CloudUploadOutlinedIcon sx={{ fontSize: 40, color: "primary.main", mb: 1 }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary", px: 2, textAlign: "center" }}>
                {image ? image.name : "Click to upload space image"}
              </Typography>
              <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
            </Box>

            <TextField
              fullWidth type="number" label="Daily Sunlight Exposure (hours)"
              value={sunlight} onChange={(e) => setSunlight(e.target.value)}
              inputProps={{ min: 0, max: 24, step: 0.5 }}
              sx={{ mb: 3, "& .MuiOutlinedInput-root": selectStyles }}
            />

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel id="water-label" sx={{ backgroundColor: "#FFFFFF", px: 1 }}>Water Availability</InputLabel>
              <Select labelId="water-label" label="Water Availability" value={waterAvailability} onChange={(e) => setWaterAvailability(e.target.value)} sx={selectStyles}>
                <MenuItem value="reliable">Reliable</MenuItem>
                <MenuItem value="intermittent">Intermittent</MenuItem>
                <MenuItem value="limited">Limited</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth type="number" label="Available Area (sq. ft.)"
              value={availableArea} onChange={(e) => setAvailableArea(e.target.value)}
              inputProps={{ min: 0.1, step: 1 }}
              sx={{ mb: 3, "& .MuiOutlinedInput-root": selectStyles }}
            />

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel id="maintenance-label" sx={{ backgroundColor: "#FFFFFF", px: 1 }}>Maintenance Preference</InputLabel>
              <Select labelId="maintenance-label" label="Maintenance Preference" value={maintenance} onChange={(e) => setMaintenance(e.target.value)} sx={selectStyles}>
                <MenuItem value="low">Low</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="high">High</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 4 }}>
              <InputLabel id="season-label" sx={{ backgroundColor: "#FFFFFF", px: 1 }}>Growing Season (optional)</InputLabel>
              <Select labelId="season-label" label="Growing Season (optional)" value={season} onChange={(e) => setSeason(e.target.value)} sx={selectStyles}>
                <MenuItem value="">Not specified</MenuItem>
                <MenuItem value="rabi">Rabi</MenuItem>
                <MenuItem value="kharif">Kharif</MenuItem>
                <MenuItem value="zaid">Zaid</MenuItem>
                <MenuItem value="perennial">Perennial</MenuItem>
              </Select>
            </FormControl>

            {error && <Alert severity="error" sx={{ mb: 3, borderRadius: "12px" }}>{error}</Alert>}

            <Button
              variant="contained" fullWidth onClick={handleAnalyzeSpace}
              disabled={loading || !image}
              startIcon={!loading && <AutoAwesomeIcon />}
              sx={{ py: 1.5, backgroundColor: "text.primary", color: "#FFFFFF", borderRadius: "50px", fontSize: "1rem", boxShadow: "none", "&:hover": { backgroundColor: "action.hover", boxShadow: "none" }, "&:disabled": { backgroundColor: "#E5E8DF" } }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Analyze Space"}
            </Button>
          </Box>

          <Box sx={{ flex: 1, backgroundColor: "#F0F2EB", p: { xs: 4, md: 6 }, display: "flex", flexDirection: "column" }}>
            {imagePreview ? (
              <Box sx={{ width: "100%", height: "200px", borderRadius: "20px", overflow: "hidden", border: "1px solid #E5E8DF", mb: 4, backgroundColor: "#FFFFFF", flexShrink: 0 }}>
                <img src={imagePreview} alt="Uploaded growing space" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </Box>
            ) : (
              <Box sx={{ width: "100%", height: "200px", borderRadius: "20px", border: "1px dashed #A3ADA7", display: "flex", alignItems: "center", justifyContent: "center", mb: 4, flexShrink: 0 }}>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>Image preview will appear here</Typography>
              </Box>
            )}

            {analysisResult ? (
              <Box sx={{ flex: 1, backgroundColor: "text.primary", borderRadius: "20px", p: { xs: 3, md: 4 }, display: "flex", flexDirection: "column", gap: 3 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1, pb: 2, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                  <Typography variant="overline" sx={{ color: "secondary.main", letterSpacing: "2px", fontWeight: 600 }}>Diagnostic Complete</Typography>
                  <Chip label={\`\${recommendations?.eligibleCount ?? 0} eligible crops\`} size="small" sx={{ backgroundColor: "rgba(131, 170, 70, 0.2)", color: "secondary.main", fontWeight: 600, border: "1px solid rgba(131, 170, 70, 0.3)" }} />
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 0.5 }}>Identified Space Profile</Typography>
                  <Typography variant="h5" sx={{ color: "#FFFFFF", fontWeight: 500, textTransform: "capitalize" }}>{vision?.spaceType || recommendations?.spaceType || "Unknown Space"}</Typography>
                  <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.7)", mt: 1 }}>Image quality: {vision?.imageQuality || "Not available"}</Typography>
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 1 }}>Visible Features</Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {(vision?.visibleFeatures || []).map((feature, idx) => <Chip key={idx} label={feature} size="small" sx={{ backgroundColor: "rgba(255,255,255,0.12)", color: "#FFFFFF" }} />)}
                    {!vision?.visibleFeatures?.length && <Typography sx={{ color: "rgba(255,255,255,0.6)" }}>No visible features returned.</Typography>}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 1 }}>Suggested Growing Methods</Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {(vision?.growingMethods || []).map((method, idx) => <Chip key={idx} label={method} size="small" sx={{ backgroundColor: "rgba(131,170,70,0.2)", color: "secondary.main" }} />)}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 0.5 }}>Primary Strategy</Typography>
                  <Typography variant="h6" sx={{ color: "secondary.main", fontWeight: 500 }}>{recommendations?.primaryRecommendation || "Manual assessment required"}</Typography>
                </Box>

                <Divider sx={{ borderColor: "rgba(255,255,255,0.15)" }} />
                <Box>
                  <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 1.5 }}>Suitable Crops</Typography>
                  {crops.length ? crops.map((crop, idx) => (
                    <Box key={crop.cropId || crop.crop || idx} sx={{ mb: 2, p: 2, borderRadius: "12px", backgroundColor: "rgba(255,255,255,0.08)" }}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", mb: 1 }}>
                        <Typography sx={{ color: "#FFFFFF", fontWeight: 600 }}>{crop.crop}</Typography>
                        <Chip label={\`\${crop.matchScore ?? crop.score ?? 0}% match\`} size="small" sx={{ backgroundColor: "rgba(131,170,70,0.2)", color: "secondary.main" }} />
                      </Box>
                      <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)" }}>
                        {crop.recommendationConfidence || crop.confidence || "Confidence unavailable"} confidence · {crop.evidenceCoverage ?? 0}% evidence coverage
                      </Typography>
                      {!!crop.reasons?.length && <Box sx={{ mt: 1 }}>{crop.reasons.slice(0, 2).map((reason, reasonIndex) => <Typography key={reasonIndex} variant="body2" sx={{ color: "rgba(255,255,255,0.8)", fontSize: "0.78rem" }}>• {reason}</Typography>)}</Box>}
                    </Box>
                  )) : <Typography sx={{ color: "rgba(255,255,255,0.6)" }}>No suitable crops were returned for this space.</Typography>}
                </Box>

                {!!(vision?.potentialConstraints || []).length && (
                  <Box>
                    <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 1 }}>Potential Constraints</Typography>
                    {(vision.potentialConstraints || []).map((item, idx) => <Typography key={idx} variant="body2" sx={{ color: "rgba(255,255,255,0.8)" }}>• {item}</Typography>)}
                  </Box>
                )}

                {!!(recommendations?.warnings || []).length && (
                  <Box>
                    <Typography variant="caption" sx={{ color: "rgba(246, 247, 242, 0.5)", textTransform: "uppercase", letterSpacing: "1px", display: "block", mb: 1 }}>Notes</Typography>
                    {(recommendations.warnings || []).map((warning, idx) => <Typography key={idx} variant="body2" sx={{ color: "rgba(255,255,255,0.8)", mb: 0.5 }}>• {warning}</Typography>)}
                  </Box>
                )}
                {recommendations?.scoringNote && <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.5)" }}>{recommendations.scoringNote}</Typography>}
              </Box>
            ) : (
              <Box sx={{ flex: 1, backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E8DF", display: "flex", alignItems: "center", justifyContent: "center", p: 3, textAlign: "center" }}>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>Upload an image and set your parameters to generate an intelligent farming strategy.</Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Container>
    </Box>
  );
};

export default SpaceAnalysis;
