/**
 * Add / Update employee form (controlled components).
 * - Client-side validation mirrors the backend rules.
 * - Profile picture: type/size checked on the client, preview before upload.
 * - Submits multipart/form-data (FormData) so the image travels with the fields.
 */
import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';
import FormHelperText from '@mui/material/FormHelperText';
import Divider from '@mui/material/Divider';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EmployeeAvatar from './EmployeeAvatar';
import { validateEmployee, validateImageFile, ALLOWED_IMAGE_TYPES } from '../utils/validation';

const EMPTY = {
  first_name: '', last_name: '', email: '', position: '', department: '', salary: '', date_of_joining: '',
};

const FIELDS = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'position', label: 'Position', placeholder: 'e.g. Software Developer' },
  { name: 'department', label: 'Department', placeholder: 'e.g. Engineering' },
  { name: 'salary', label: 'Salary (CAD / year)', type: 'number' },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date' },
];

export default function EmployeeForm({
  initialValues,
  existingPicture = null,
  mode = 'create',
  submitting = false,
  serverErrors = {},
  submitLabel = 'Save',
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const fileInputRef = useRef(null);

  // Show errors returned by the backend next to the matching inputs.
  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length) setErrors((prev) => ({ ...prev, ...serverErrors }));
  }, [serverErrors]);

  // Free the object URL used for the preview.
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];
    // Reset the input so choosing the same file again still triggers onChange.
    // eslint-disable-next-line no-param-reassign
    event.target.value = '';
    if (!selected) return;
    const message = validateImageFile(selected);
    if (message) {
      setErrors((prev) => ({ ...prev, profile_picture: message }));
      return;
    }
    setErrors((prev) => ({ ...prev, profile_picture: undefined }));
    setFile(selected);
    setRemovePicture(false);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const clearSelectedFile = () => {
    setFile(null);
    setPreviewUrl(null);
    setErrors((prev) => ({ ...prev, profile_picture: undefined }));
  };

  const handleRemovePicture = () => {
    clearSelectedFile();
    setRemovePicture(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (submitting) return;
    const validationErrors = validateEmployee(values);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      const first = Object.keys(validationErrors)[0];
      document.getElementById(`employee-${first}`)?.focus();
      return;
    }
    const formData = new FormData();
    Object.keys(EMPTY).forEach((key) => formData.append(key, String(values[key]).trim()));
    if (file) formData.append('profile_picture', file);
    else if (mode === 'edit' && removePicture) formData.append('remove_picture', 'true');
    onSubmit(formData);
  };

  const hasStoredPicture = Boolean(existingPicture) && !removePicture;
  const showRemove = Boolean(file) || hasStoredPicture;

  return (
    <Card component="form" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mb: 2 }}>Profile picture</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }}>
          <EmployeeAvatar
            size={96}
            src={previewUrl || undefined}
            path={hasStoredPicture ? existingPicture : null}
            name={`${values.first_name} ${values.last_name}`.trim() || 'new employee'}
          />
          <Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <input
                ref={fileInputRef}
                id="employee-profile_picture"
                type="file"
                accept={ALLOWED_IMAGE_TYPES.join(',')}
                hidden
                onChange={handleFileChange}
              />
              <Button
                variant="outlined"
                startIcon={<PhotoCameraOutlinedIcon />}
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting}
                aria-describedby="picture-help"
              >
                {file || hasStoredPicture ? 'Replace image' : 'Choose image'}
              </Button>
              {showRemove && (
                <Button color="inherit" startIcon={<DeleteOutlineIcon />} onClick={file ? clearSelectedFile : handleRemovePicture} disabled={submitting}>
                  {file ? 'Undo selection' : 'Remove picture'}
                </Button>
              )}
            </Stack>
            <FormHelperText id="picture-help" error={Boolean(errors.profile_picture)} sx={{ mt: 1 }}>
              {errors.profile_picture
                || (file ? `Selected: ${file.name} (${(file.size / 1024).toFixed(0)} KB) — preview shown` : 'JPEG, PNG or WebP, up to 2 MB.')}
            </FormHelperText>
            {removePicture && mode === 'edit' && !file && (
              <FormHelperText>The current picture will be removed when you save.</FormHelperText>
            )}
          </Box>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mb: 2 }}>Employee details</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
          {FIELDS.map((f) => (
            <TextField
              key={f.name}
              id={`employee-${f.name}`}
              name={f.name}
              label={f.label}
              type={f.type || 'text'}
              value={values[f.name]}
              onChange={handleChange}
              error={Boolean(errors[f.name])}
              helperText={errors[f.name] || ' '}
              placeholder={f.placeholder}
              autoComplete={f.autoComplete || 'off'}
              required
              disabled={submitting}
              slotProps={{
                inputLabel: f.type === 'date' ? { shrink: true } : undefined,
                htmlInput: f.name === 'salary' ? { min: 1, step: '0.01', inputMode: 'decimal' } : undefined,
                input: f.name === 'salary'
                  ? { startAdornment: <InputAdornment position="start">$</InputAdornment> }
                  : undefined,
              }}
            />
          ))}
        </Box>

        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5} justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button onClick={onCancel} disabled={submitting} color="inherit">Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {submitting ? 'Saving…' : submitLabel}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
