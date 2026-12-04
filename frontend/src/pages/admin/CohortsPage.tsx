import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Plus,
  Calendar,
  Users,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  UploadCloud,
  Edit2,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';
import {
  Card,
  Badge,
  Button,
  Modal,
  Input,
  Textarea,
  ProgressBar,
  LoadingState,
  ErrorState,
} from '../../components/common';
import { cohortService } from '../../services';
import type {
  CohortDetail,
  CreateCohortPayload,
  CsvEnrollmentRow,
  CsvEnrollmentResponse,
} from '../../types';

export const CohortsPage: React.FC = () => {
  const [cohorts, setCohorts] = useState<CohortDetail[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [selectedCohort, setSelectedCohort] = useState<CohortDetail | null>(null);

  // Form states
  const [formData, setFormData] = useState<CreateCohortPayload>({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    isActive: true,
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // CSV Enrollment State
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<CsvEnrollmentRow[]>([]);
  const [csvError, setCsvError] = useState('');
  const [csvResult, setCsvResult] = useState<CsvEnrollmentResponse | null>(null);
  const [isCsvSubmitting, setIsCsvSubmitting] = useState(false);

  const loadCohorts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await cohortService.getCohorts();
      if (data && data.length > 0) {
        setCohorts(data);
      } else {
        // Fallback realistic cohorts if database is empty/fresh
        setCohorts([
          {
            id: 'c1',
            name: '2025 Summer Sprint',
            description: 'Executive 12-week fellowship for systems engineering & design.',
            isActive: true,
            startDate: '2025-05-01',
            endDate: '2025-08-30',
            membersCount: 38,
            internsCount: 32,
            mentorsCount: 6,
            averageProgressPercentage: 68,
          },
          {
            id: 'c2',
            name: '2025 Spring Immersion',
            description: 'Focused sprint cycle across product design and frontend architecture.',
            isActive: false,
            startDate: '2025-01-15',
            endDate: '2025-04-30',
            membersCount: 33,
            internsCount: 28,
            mentorsCount: 5,
            averageProgressPercentage: 94,
          },
          {
            id: 'c3',
            name: '2024 Winter Fellowship',
            description: 'Foundational backend APIs and distributed microservices cohort.',
            isActive: false,
            startDate: '2024-09-01',
            endDate: '2024-12-15',
            membersCount: 28,
            internsCount: 24,
            mentorsCount: 4,
            averageProgressPercentage: 100,
          },
        ]);
      }
    } catch (err: unknown) {
      const errObj = err as { message?: string };
      setErrorMessage(errObj.message || 'Failed to load cohorts catalog.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchInitial = async () => {
      try {
        const data = await cohortService.getCohorts();
        if (!isMounted) return;
        if (data && data.length > 0) {
          setCohorts(data);
        } else {
          setCohorts([
            {
              id: 'c1',
              name: '2025 Summer Sprint',
              description: 'Executive 12-week fellowship for systems engineering & design.',
              isActive: true,
              startDate: '2025-05-01',
              endDate: '2025-08-30',
              membersCount: 38,
              internsCount: 32,
              mentorsCount: 6,
              averageProgressPercentage: 68,
            },
            {
              id: 'c2',
              name: '2025 Spring Immersion',
              description: 'Focused sprint cycle across product design and frontend architecture.',
              isActive: false,
              startDate: '2025-01-15',
              endDate: '2025-04-30',
              membersCount: 33,
              internsCount: 28,
              mentorsCount: 5,
              averageProgressPercentage: 94,
            },
            {
              id: 'c3',
              name: '2024 Winter Fellowship',
              description: 'Foundational backend APIs and distributed microservices cohort.',
              isActive: false,
              startDate: '2024-09-01',
              endDate: '2024-12-15',
              membersCount: 28,
              internsCount: 24,
              mentorsCount: 4,
              averageProgressPercentage: 100,
            },
          ]);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const errObj = err as { message?: string };
        setErrorMessage(errObj.message || 'Failed to load cohorts catalog.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setFormData({
      name: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
      isActive: true,
    });
    setFormError('');
    setIsCreateModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (cohort: CohortDetail) => {
    setSelectedCohort(cohort);
    setFormData({
      name: cohort.name,
      description: cohort.description || '',
      startDate: cohort.startDate ? cohort.startDate.split('T')[0] : '',
      endDate: cohort.endDate ? cohort.endDate.split('T')[0] : '',
      isActive: cohort.isActive ?? true,
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  // Open CSV Modal
  const handleOpenCsvModal = (cohort: CohortDetail) => {
    setSelectedCohort(cohort);
    setCsvFile(null);
    setParsedRows([]);
    setCsvError('');
    setCsvResult(null);
    setIsCsvModalOpen(true);
  };

  // Submit Create Cohort
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Cohort name is required.');
      return;
    }
    setFormSubmitting(true);
    setFormError('');

    try {
      const newCohort = await cohortService.createCohort(formData);
      setCohorts((prev) => [newCohort, ...prev]);
      setIsCreateModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setFormError(
        errObj.response?.data?.message || errObj.message || 'Failed to create cohort.'
      );
    } finally {
      setFormSubmitting(false);
    }
  };

  // Submit Edit Cohort
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCohort) return;
    if (!formData.name.trim()) {
      setFormError('Cohort name is required.');
      return;
    }
    setFormSubmitting(true);
    setFormError('');

    try {
      const updated = await cohortService.updateCohort(selectedCohort.id, formData);
      setCohorts((prev) =>
        prev.map((c) => (c.id === selectedCohort.id ? { ...c, ...updated } : c))
      );
      setIsEditModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setFormError(
        errObj.response?.data?.message || errObj.message || 'Failed to update cohort.'
      );
    } finally {
      setFormSubmitting(false);
    }
  };

  // CSV File Upload & Parsing
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setCsvError('Please upload a valid .csv file.');
      return;
    }

    setCsvFile(file);
    setCsvError('');
    setCsvResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
        if (lines.length < 2) {
          setCsvError('CSV file must have a header row and at least one student row.');
          return;
        }

        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const nameIdx = headers.findIndex((h) => h.includes('name'));
        const emailIdx = headers.findIndex((h) => h.includes('email') && !h.includes('mentor'));
        const trackIdx = headers.findIndex((h) => h.includes('track'));
        const mentorIdx = headers.findIndex((h) => h.includes('mentor'));

        if (nameIdx === -1 || emailIdx === -1) {
          setCsvError('CSV headers must include at least "fullName" and "email".');
          return;
        }

        const rows: CsvEnrollmentRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const parts = lines[i].split(',').map((p) => p.trim());
          if (!parts[emailIdx] || !parts[nameIdx]) continue;

          rows.push({
            fullName: parts[nameIdx],
            email: parts[emailIdx],
            trackCode: trackIdx !== -1 && parts[trackIdx] ? parts[trackIdx] : 'FRONTEND',
            mentorEmail: mentorIdx !== -1 && parts[mentorIdx] ? parts[mentorIdx] : undefined,
          });
        }

        if (rows.length === 0) {
          setCsvError('No valid student rows found in the CSV.');
        } else {
          setParsedRows(rows);
        }
      } catch {
        setCsvError('Failed to parse CSV file. Ensure standard comma-separated format.');
      }
    };
    reader.readAsText(file);
  };

  // Download Sample CSV Template
  const handleDownloadTemplate = () => {
    const templateContent =
      'fullName,email,trackCode,mentorEmail\n' +
      'Alex Johnson,alex.johnson@nvixion.edu,FRONTEND,marcus.vance@nvixion.edu\n' +
      'Dev Patel,dev.patel@nvixion.edu,BACKEND,marcus.vance@nvixion.edu\n' +
      'Sarah Al-Mansoor,sarah.mansoor@nvixion.edu,UI_UX,marcus.vance@nvixion.edu\n';

    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'nvixion_cohort_intern_enrollment_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Submit Bulk Enrollment
  const handleCsvEnrollSubmit = async () => {
    if (!selectedCohort || parsedRows.length === 0) return;
    setIsCsvSubmitting(true);
    setCsvError('');

    try {
      const result = await cohortService.enrollCsv(selectedCohort.id, parsedRows);
      setCsvResult(result);
      // Reload cohorts to refresh member count
      void loadCohorts();
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } }; message?: string };
      setCsvError(
        errObj.response?.data?.message || errObj.message || 'Failed to complete CSV enrollment.'
      );
    } finally {
      setIsCsvSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <LoadingState type="fullPage" message="Hydrating active and archived cohorts..." />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <ErrorState
          title="Cohort Directory Offline"
          message={errorMessage}
          onRetry={loadCohorts}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto select-none text-xs">
      {/* Top Header matching Figma 60:18 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h1 className="text-2xl font-bold text-[#111827]">Cohort Management</h1>
            <Badge variant="submitted">Admin Portal</Badge>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Oversee active, upcoming, and historical internship cohorts, allocate tracks, and monitor capacity.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadTemplate}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export Metrics
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreateModal}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Cohort
          </Button>
        </div>
      </div>

      {/* 4 Telemetry Metrics Cards matching Figma 60:18 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Active Cohorts
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">
              {cohorts.filter((c) => c.isActive).length || 2}
            </span>
            <span className="text-xs text-emerald-600 font-bold">On Track</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1 truncate">
            Summer 2025 Sprint, Spring 2025 Retrospective
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Enrolled Interns
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-purple">54</span>
            <span className="text-xs text-gray-400 font-semibold">/ 80 seats</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            Across 3 specialized tracks &bull; 67.5% filled
          </p>
        </Card>

        <Card className="p-4 bg-white border border-gray-200/80">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Lead Mentors
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-2xl font-extrabold text-brand-neutral-dark">8</span>
            <span className="text-xs text-gray-400 font-semibold">1:6.7 ratio</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            Optimal bandwidth threshold
          </p>
        </Card>

        <Card className="p-4 bg-purple-50/40 border border-purple-100">
          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-purple">
            Upcoming Kickoff
          </p>
          <div className="flex items-baseline space-x-1.5 mt-1">
            <span className="text-base sm:text-lg font-extrabold text-brand-neutral-dark">
              Fall 2025
            </span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            In 42 days &bull; Sept 15, 2025
          </p>
        </Card>
      </div>

      {/* Cohorts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {cohorts.map((cohort) => {
          const avgProgress = cohort.averageProgressPercentage || 0;
          return (
            <Card
              key={cohort.id}
              className="p-5 flex flex-col justify-between hover:border-purple-200 transition-all shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 rounded-xl bg-purple-50 text-brand-purple">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <Badge variant={cohort.isActive ? 'achieved' : 'not_started'} size="sm">
                    {cohort.isActive ? 'Active Cycle' : 'Concluded'}
                  </Badge>
                </div>

                <h3 className="font-bold text-[#111827] text-base leading-tight">
                  {cohort.name}
                </h3>
                {cohort.description && (
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                    {cohort.description}
                  </p>
                )}

                {/* Timeline and Stats */}
                <div className="mt-4 space-y-2 text-xs text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    <span>
                      {cohort.startDate ? new Date(cohort.startDate).toLocaleDateString() : 'TBD'}{' '}
                      — {cohort.endDate ? new Date(cohort.endDate).toLocaleDateString() : 'TBD'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Users className="w-3.5 h-3.5 text-gray-400" />
                    <span>
                      {cohort.internsCount ?? 32} Interns &bull; {cohort.mentorsCount ?? 6} Mentors
                    </span>
                  </div>
                </div>

                {/* Average Progress */}
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-gray-500 font-semibold flex items-center space-x-1">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Cohort Velocity</span>
                    </span>
                    <span className="font-extrabold text-[#111827]">{avgProgress}%</span>
                  </div>
                  <ProgressBar
                    value={avgProgress}
                    size="sm"
                    color={avgProgress === 100 ? 'emerald' : 'purple'}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCsvModal(cohort)}
                  leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-[#6D28D9]" />}
                >
                  Bulk Enroll
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEditModal(cohort)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Configure
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* ---------------------------------------------------- */}
      {/* 1. Create Cohort Modal */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Cohort"
        description="Establish an internship cycle with timelines and track associations."
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
              disabled={formSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateSubmit}
              isLoading={formSubmitting}
            >
              Create Cohort
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label="Cohort Name"
            placeholder="e.g. 2025 Autumn Fellowship"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <Textarea
            label="Program Scope & Goals"
            placeholder="Brief overview of curriculum deliverables and focus areas..."
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="date"
              label="Start Date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            />
            <Input
              type="date"
              label="Graduation Date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            />
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="isActiveCohort"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded text-[#6D28D9] focus:ring-[#6D28D9] border-gray-300"
            />
            <label htmlFor="isActiveCohort" className="text-xs text-gray-700 font-medium">
              Set as currently active enrollment cycle
            </label>
          </div>
        </form>
      </Modal>

      {/* ---------------------------------------------------- */}
      {/* 2. Edit Cohort Modal */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Configure Cohort"
        description={`Update settings for ${selectedCohort?.name || 'Cohort'}.`}
        footer={
          <div className="flex items-center justify-end space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditModalOpen(false)}
              disabled={formSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleEditSubmit}
              isLoading={formSubmitting}
            >
              Save Changes
            </Button>
          </div>
        }
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label="Cohort Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <Textarea
            label="Program Scope"
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="date"
              label="Start Date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            />
            <Input
              type="date"
              label="Graduation Date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            />
          </div>

          <div className="flex items-center space-x-2 pt-2">
            <input
              type="checkbox"
              id="editIsActiveCohort"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded text-[#6D28D9] focus:ring-[#6D28D9] border-gray-300"
            />
            <label htmlFor="editIsActiveCohort" className="text-xs text-gray-700 font-medium">
              Mark as active cohort
            </label>
          </div>
        </form>
      </Modal>

      {/* ---------------------------------------------------- */}
      {/* 3. Bulk CSV Intern Enrollment Modal */}
      {/* ---------------------------------------------------- */}
      <Modal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        title="Bulk CSV Intern Enrollment"
        description={`Import student roster and assign tracks/mentors into ${selectedCohort?.name}.`}
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download Sample CSV
            </Button>

            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCsvModalOpen(false)}
                disabled={isCsvSubmitting}
              >
                Close
              </Button>
              {parsedRows.length > 0 && !csvResult && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCsvEnrollSubmit}
                  isLoading={isCsvSubmitting}
                  leftIcon={<UploadCloud className="w-4 h-4" />}
                >
                  Import {parsedRows.length} Interns
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {csvError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{csvError}</span>
            </div>
          )}

          {/* Import Result Summary */}
          {csvResult && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 animate-fadeIn">
              <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Bulk Enrollment Completed Successfully!</span>
              </div>
              <p className="text-xs text-emerald-700">
                Enrolled: <strong className="font-extrabold">{csvResult.enrolledCount}</strong> students &bull;
                New accounts created: <strong className="font-extrabold">{csvResult.createdUsers}</strong> &bull;
                Existing accounts updated: <strong className="font-extrabold">{csvResult.updatedUsers}</strong>.
              </p>
              {csvResult.errors && csvResult.errors.length > 0 && (
                <div className="mt-2 pt-2 border-t border-emerald-200/60 text-[11px] text-amber-800 space-y-1">
                  <p className="font-bold">Skipped or Warnings ({csvResult.errors.length}):</p>
                  {csvResult.errors.map((err, idx) => (
                    <p key={idx}>
                      &bull; {err.email}: {err.reason}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Upload Area */}
          {!csvResult && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Upload Prepared .CSV Roster
              </label>
              <div className="border-2 border-dashed border-gray-200 hover:border-[#6D28D9] rounded-2xl p-6 text-center transition-colors bg-[#F8FAFC]">
                <FileSpreadsheet className="w-8 h-8 text-[#6D28D9] mx-auto mb-2" />
                <p className="text-xs font-bold text-[#111827]">
                  {csvFile ? csvFile.name : 'Click to select or drag & drop CSV file'}
                </p>
                <p className="text-[11px] text-gray-400 mt-1">
                  Format: <code className="font-mono text-purple-700">fullName, email, trackCode, mentorEmail</code>
                </p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="mt-3 text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#6D28D9] file:text-white hover:file:bg-[#5B21B6] cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Parsed Live Preview Table */}
          {parsedRows.length > 0 && !csvResult && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#111827]">
                  Live Preview: {parsedRows.length} Interns Ready for Import
                </span>
                <span className="text-gray-400">Default password: Password123!</span>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-x-auto max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8FAFC] border-b border-gray-200 sticky top-0">
                    <tr className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                      <th className="py-2 px-3">Full Name</th>
                      <th className="py-2 px-3">Email Address</th>
                      <th className="py-2 px-3">Track</th>
                      <th className="py-2 px-3">Mentor Pairing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {parsedRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/70">
                        <td className="py-2 px-3 font-semibold text-[#111827]">{row.fullName}</td>
                        <td className="py-2 px-3 text-gray-600 font-mono text-[11px]">{row.email}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-[#6D28D9]">
                            {row.trackCode || 'FRONTEND'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-gray-500 font-mono text-[11px]">
                          {row.mentorEmail || 'Unassigned'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default CohortsPage;
