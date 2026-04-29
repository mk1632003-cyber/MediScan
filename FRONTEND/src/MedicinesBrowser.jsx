import React, { useState, useEffect } from 'react';
import { Pill, Search, Package, IndianRupee } from 'lucide-react';
import { api } from './lib/api';
import { useLocation } from 'react-router-dom';

export default function MedicinesBrowser() {
  const location = useLocation();
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState(location.state?.initialSearch || '');
  const [category, setCategory] = useState('All');
  const [categories, setCategories] = useState(['All']);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load categories
    api.getCategories().then(res => {
      setCategories(['All', ...res.data]);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    api.getMedicines(search, category).then(res => {
      setMedicines(res.data);
      setLoading(false);
    });
  }, [search, category]);

  return (
    <div className="animate-in fade-in duration-700 p-8">
      <div className="section-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h2 className="section-title" style={{ fontSize: '2.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <Pill size={32} color="var(--accent-blue)" />
            Medicine <span style={{ color: 'var(--accent-blue)' }}>Catalog</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            Browse and search our comprehensive medicine database.
          </p>
        </div>
      </div>

      {/* Search and Filter */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '300px' }}>
          <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search by name, generic name, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '1rem 1rem 1rem 3rem',
              borderRadius: '12px',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-primary)',
              fontSize: '1rem'
            }}
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{
            padding: '1rem',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-primary)',
            fontSize: '1rem',
            minWidth: '200px'
          }}
        >
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ margin: '0 auto', width: '50px', height: '50px', borderWidth: '3px' }}></div>
        </div>
      ) : medicines.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', border: '2px dashed var(--glass-border)', borderRadius: '24px' }}>
          <Search size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', display: 'block' }} />
          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>No medicines found</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your search terms or category filter.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {medicines.map(med => (
            <div key={med.id} className="glass-panel hover-glow" style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-blue)', marginBottom: '0.2rem' }}>{med.name}</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>{med.generic_name}</p>
                </div>
                <span className="badge" style={{ fontSize: '0.7rem', background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)' }}>
                  {med.category}
                </span>
              </div>

              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', opacity: 0.9, flex: 1, marginBottom: '1.5rem', lineHeight: 1.5 }}>
                {med.description}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                  <Package size={16} />
                  <span style={{ fontSize: '0.85rem' }}>{med.stock} in stock</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#34d399', fontWeight: 800, fontSize: '1.1rem' }}>
                  <IndianRupee size={16} />
                  {med.price.toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
