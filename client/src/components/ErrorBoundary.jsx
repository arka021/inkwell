import { Component } from 'react';
import { Button } from '@mui/material';
import EmptyState from './EmptyState';

// Shows a message instead of a blank page when a component crashes
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error(error, info);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <EmptyState
        title="Something went wrong"
        text="Reload the page to continue."
        action={<Button variant="contained" onClick={() => window.location.reload()}>Reload</Button>}
      />
    );
  }
}
