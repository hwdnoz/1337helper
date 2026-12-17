"""
Simple in-memory configuration service

This provides a single source of truth for application configuration without external dependencies.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class ConfigService:
    """In-memory configuration state management"""

    def __init__(self):
        self._current_model = 'gemini-2.5-flash'

        # RAG settings
        self._rag_enabled = False
        self._rag_doc_id_counter = 0

    def set_current_model(self, model: str) -> str:
        """Set the current LLM model"""
        self._current_model = model
        logger.info(f"Current model set to: {model}")
        return model

    def get_current_model(self) -> str:
        """Get the current LLM model"""
        return self._current_model

    # RAG configuration methods
    def set_rag_enabled(self, enabled: bool) -> bool:
        """Enable or disable RAG"""
        self._rag_enabled = enabled
        logger.info(f"RAG enabled set to: {enabled}")
        return enabled

    def is_rag_enabled(self) -> bool:
        """Check if RAG is enabled"""
        return self._rag_enabled

    def increment_rag_doc_id(self) -> int:
        """Increment and return the RAG document ID counter"""
        self._rag_doc_id_counter += 1
        return self._rag_doc_id_counter

    def get_rag_doc_id_counter(self) -> int:
        """Get the current RAG document ID counter"""
        return self._rag_doc_id_counter


# Global singleton instance
config = ConfigService()
